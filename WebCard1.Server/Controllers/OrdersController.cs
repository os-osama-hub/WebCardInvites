using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/orders")]
[EnableRateLimiting("public")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ILogger<OrdersController> _log;
    private readonly NotificationService _notifier;

    public OrdersController(AppDbContext db, ILogger<OrdersController> log, NotificationService notifier)
    {
        _db = db;
        _log = log;
        _notifier = notifier;
    }

    // GET api/orders/slug-available?slug=ahmad-sara
    [HttpGet("slug-available")]
    public async Task<SlugCheckDto> SlugAvailable([FromQuery] string? slug)
    {
        var s = (slug ?? "").Trim().ToLowerInvariant();
        if (!OrderRules.IsValidSlug(s))
            return new SlugCheckDto { SlugAvailable = false, SlugReason = "invalid" };

        var taken = await _db.Invitations.AnyAsync(i => i.InvitationSlug == s);
        return new SlugCheckDto { SlugAvailable = !taken, SlugReason = taken ? "taken" : "" };
    }

    // POST api/orders ← إنشاء طلب جديد (بانتظار الدفع)
    [HttpPost]
    public async Task<ActionResult<OrderCreatedDto>> Create(OrderCreateDto dto)
    {
        // 1) التصميم
        var t = await _db.Templates
            .Include(x => x.Features)
            .FirstOrDefaultAsync(x => x.TemplateId == dto.OrderTemplateId && x.TemplateIsActive);
        if (t == null) return BadRequest("التصميم مش موجود.");

        // 2) الرابط
        var slug = dto.OrderSlug.Trim().ToLowerInvariant();
        if (!OrderRules.IsValidSlug(slug))
            return BadRequest("رابط الدعوة لازم يكون حروف إنجليزية صغيرة وأرقام وشرطة (-) بس.");
        if (await _db.Invitations.AnyAsync(i => i.InvitationSlug == slug))
            return Conflict("رابط الدعوة مأخوذ، اختار غيره.");

        // 3) التاريخ
        var eventDate = dto.OrderEventDate!.Value.Date;
        if (eventDate < DateTime.Today)
            return BadRequest("تاريخ المناسبة لازم يكون بالمستقبل.");

        // 4) بيانات الزبون
        var customerPhone = OrderRules.CleanPhone(dto.OrderCustomerPhone);
        if (customerPhone == null) return BadRequest("رقم الواتساب مش صحيح.");

        // 5) الخانات (بس اللي بالقالب)
        var templateFields = JsonSerializer.Deserialize<List<string>>(t.TemplateFieldsJson) ?? new();
        var values = OrderRules.CleanValues(dto.OrderValues, templateFields);
        foreach (var required in OrderRules.RequiredFields.Where(templateFields.Contains))
            if (!values.ContainsKey(required))
                return BadRequest("في خانات مطلوبة لسا فاضية.");

        // 6) الميزات والباقة
        var templateFeatures = t.Features.Where(f => f.FeatureIsActive).ToDictionary(f => f.FeatureKey);
        var chosen = new HashSet<string>(dto.OrderFeatureKeys.Where(templateFeatures.ContainsKey));

        Package? package = null;
        if (dto.OrderPackageId != null)
        {
            package = await _db.Packages.AsNoTracking()
                .Include(p => p.Features)
                .FirstOrDefaultAsync(p => p.PackageId == dto.OrderPackageId && p.PackageIsActive);

            if (package == null || package.Features.Any(f => !templateFeatures.ContainsKey(f.FeatureKey)))
                return BadRequest("الباقة مش متوفرة لهالتصميم.");

            foreach (var f in package.Features) chosen.Add(f.FeatureKey);
        }

        // ميزة بتعتمد على ثانية
        foreach (var key in chosen.ToList())
        {
            var requires = templateFeatures[key].FeatureRequiresKey;
            if (requires != null && !chosen.Contains(requires)) chosen.Remove(key);
        }


        // 7) السعر (بالسيرفر دايماً)
        decimal total;
        if (package != null)
        {
            var packageKeys = package.Features.Select(f => f.FeatureKey).ToHashSet();
            total = package.PackagePrice + chosen
                .Where(k => !packageKeys.Contains(k))
                .Sum(k => templateFeatures[k].FeaturePrice);
        }
        else
        {
            total = t.TemplateBasePrice + chosen.Sum(k => templateFeatures[k].FeaturePrice);
        }

        // 8) الدولة والعملة (المبلغ بعملة الزبون بينحسب بالسيرفر كمان)
        var country = CountryCatalog.Find(dto.OrderCountryCode) ?? CountryCatalog.Find(CountryCatalog.Jordan)!;

        var currency =
            await _db.Currencies.AsNoTracking()
                .FirstOrDefaultAsync(c => c.CurrencyCode == country.CurrencyCode && c.CurrencyIsActive)
            ?? await _db.Currencies.AsNoTracking()
                .FirstOrDefaultAsync(c => c.CurrencyCode == "USD");

        var currencyCode = "JOD";
        decimal rate = 1, amount = total;
        if (currency != null && currency.CurrencyCode != "JOD")
        {
            currencyCode = currency.CurrencyCode;
            rate = currency.CurrencyRatePerJod;
            amount = CurrencyMath.Convert(total, rate, currency.CurrencyRoundStep);
        }

        var method = CountryCatalog.PaysByCliq(country.Code) ? PaymentMethod.Cliq : PaymentMethod.Transfer;

        // 9) الحفظ
        var invitation = new Invitation
        {
            InvitationSlug = slug,
            InvitationOrderNumber = await NewOrderNumber(),
            TemplateId = t.TemplateId,
            InvitationCustomerName = dto.OrderCustomerName.Trim(),
            InvitationCustomerPhone = customerPhone,
            InvitationCustomerEmail = string.IsNullOrWhiteSpace(dto.OrderCustomerEmail) ? null : dto.OrderCustomerEmail.Trim(),
            InvitationFieldValuesJson = JsonSerializer.Serialize(values),
            InvitationEventDate = eventDate,
            InvitationTotalPrice = total,
            PackageId = package?.PackageId,
            InvitationRsvpWhatsAppNumber = null, // انلغى: التأكيدات بتنحفظ على الموقع
            InvitationStatus = InvitationStatus.PendingPayment,
            InvitationPaymentMethod = method,
            InvitationCountryCode = country.Code,
            InvitationCurrencyCode = currencyCode,
            InvitationAmountInCurrency = amount,
            InvitationRateUsed = rate,
            Features = chosen.Select(k => templateFeatures[k]).ToList()
        };

        _db.Invitations.Add(invitation);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            // فعلاً حدا أخذ نفس الرابط بنفس اللحظة؟
            _db.ChangeTracker.Clear();
            if (await _db.Invitations.AnyAsync(i => i.InvitationSlug == slug))
                return Conflict("رابط الدعوة انأخذ هلأ، اختار غيره.");

            // غلط ثاني بالداتابيس: منسجّله بنافذة السيرفر عشان نعرف السبب
            _log.LogError(ex, "فشل حفظ الطلب: {Message}", ex.InnerException?.Message ?? ex.Message);
            return StatusCode(500, "صار خطأ بحفظ الطلب، جرّب مرة ثانية أو تواصل معنا على الواتساب.");
        }

        return StatusCode(201, new OrderCreatedDto
        {
            OrderNumber = invitation.InvitationOrderNumber,
            OrderManageToken = invitation.InvitationManageToken,
            OrderTotalPrice = invitation.InvitationTotalPrice,
            OrderCurrencyCode = invitation.InvitationCurrencyCode,
            OrderAmountInCurrency = invitation.InvitationAmountInCurrency
        });
    }

    // POST api/orders/request ← فورم الطلب العام: الزبون بيعبّي معلوماته وملاحظاته،
    // والطلب بيوصلك على الأدمن "بانتظار التأكيد" (الدفع بيوصلك إشعار من البنك، بدون وصل)
    [HttpPost("request")]
    public async Task<ActionResult<OrderRequestCreatedDto>> CreateRequest(OrderRequestDto dto)
    {
        // فخ البوتات: إذا انعبّى، منرجّع نجاح وهمي وما منحفظ اشي
        if (!string.IsNullOrWhiteSpace(dto.Website))
            return StatusCode(201, new OrderRequestCreatedDto { RequestOrderNumber = "WC-00000" });

        // 1) التصميم
        var t = await _db.Templates
            .Include(x => x.Features)
            .FirstOrDefaultAsync(x => x.TemplateId == dto.RequestTemplateId && x.TemplateIsActive);
        if (t == null) return BadRequest("اختار التصميم.");

        // 2) بيانات الزبون
        var customerName = dto.RequestCustomerName.Trim();
        if (customerName.Length < 2) return BadRequest("اكتب اسمك.");
        var customerPhone = OrderRules.CleanPhone(dto.RequestCustomerPhone);
        if (customerPhone == null) return BadRequest("رقم الواتساب مش صحيح.");

        // 3) المناسبة
        var eventType = dto.RequestEventType.Trim();
        var owners = dto.RequestOwnerNames.Trim();
        if (eventType.Length == 0 || owners.Length == 0) return BadRequest("في خانات مطلوبة لسا فاضية.");

        var eventDate = dto.RequestEventDate!.Value.Date;
        if (eventDate < DateTime.Today) return BadRequest("تاريخ المناسبة لازم يكون بالمستقبل.");

        // 4) القيم (بتنحفظ مع الطلب، وبتطلعلك بالأدمن)
        var values = new Dictionary<string, string>
        {
            ["EventType"] = Cut(eventType),
            ["OwnerNames"] = Cut(owners)
        };
        var time = dto.RequestTimeFrom?.Trim();
        if (!string.IsNullOrEmpty(time) && TimeSpan.TryParse(time, out _)) values["TimeFrom"] = time;
        if (!string.IsNullOrWhiteSpace(dto.RequestHallName)) values["HallName"] = Cut(dto.RequestHallName.Trim());
        var map = dto.RequestMapUrl?.Trim() ?? "";
        if (map.StartsWith("https://", StringComparison.OrdinalIgnoreCase)) values["MapUrl"] = Cut(map);

        // 5) الإضافات المدفوعة اللي بهالتصميم (والمعتمدة على غيرها بتنشال إذا الأساسية مش موجودة)
        var templateFeatures = t.Features.Where(f => f.FeatureIsActive).ToDictionary(f => f.FeatureKey);
        var chosen = new HashSet<string>(dto.RequestFeatureKeys.Where(templateFeatures.ContainsKey));
        foreach (var key in chosen.ToList())
        {
            var requires = templateFeatures[key].FeatureRequiresKey;
            if (requires != null && !chosen.Contains(requires)) chosen.Remove(key);
        }

        // 6) السعر بالدينار (بالسيرفر دايماً)
        var total = t.TemplateBasePrice + chosen.Sum(k => templateFeatures[k].FeaturePrice);
        var method = string.Equals(dto.RequestPaymentMethod, "Transfer", StringComparison.OrdinalIgnoreCase)
            ? PaymentMethod.Transfer
            : PaymentMethod.Cliq;

        var notes = dto.RequestNotes?.Trim();

        // 7) الحفظ: الرابط مؤقت من رقم الطلب (wc-48213)، وبتقدر تغيّره من الأدمن
        var number = await NewOrderNumber();
        var invitation = new Invitation
        {
            InvitationSlug = await FreeSlug(number.ToLowerInvariant()),
            InvitationOrderNumber = number,
            TemplateId = t.TemplateId,
            InvitationCustomerName = customerName,
            InvitationCustomerPhone = customerPhone,
            InvitationFieldValuesJson = JsonSerializer.Serialize(values),
            InvitationEventDate = eventDate,
            InvitationTotalPrice = total,
            InvitationStatus = InvitationStatus.PaymentSubmitted,     // ← "بانتظار التأكيد" عندك
            InvitationPaymentSubmittedAt = DateTime.UtcNow,
            InvitationPaymentMethod = method,
            InvitationCountryCode = method == PaymentMethod.Cliq ? CountryCatalog.Jordan : "",
            InvitationCurrencyCode = "JOD",
            InvitationAmountInCurrency = total,
            InvitationRateUsed = 1,
            InvitationCustomerNotes = string.IsNullOrEmpty(notes) ? null : notes,
            Features = chosen.Select(k => templateFeatures[k]).ToList()
        };

        _db.Invitations.Add(invitation);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            _log.LogError(ex, "فشل حفظ فورم الطلب: {Message}", ex.InnerException?.Message ?? ex.Message);
            return StatusCode(500, "صار خطأ بإرسال الطلب، جرّب مرة ثانية أو تواصل معنا على إنستغرام.");
        }

        // 🔔 إشعار على تلفونك (لو فشل، الطلب انحفظ وبيبيّن عندك عادي)
        try { await _notifier.NotifyNewPaymentAsync(invitation, $"{Request.Scheme}://{Request.Host}"); }
        catch (Exception ex) { _log.LogWarning(ex, "ما وصل إشعار الطلب {Number}", number); }

        return StatusCode(201, new OrderRequestCreatedDto { RequestOrderNumber = number });
    }

    private static string Cut(string s) =>
        s.Length > OrderRules.MaxValueLength ? s[..OrderRules.MaxValueLength] : s;

    // wc-48213، وإذا مأخوذ (نادر) منزيد رقم
    private async Task<string> FreeSlug(string baseSlug)
    {
        var slug = baseSlug;
        for (var i = 2; await _db.Invitations.AnyAsync(x => x.InvitationSlug == slug); i++)
            slug = $"{baseSlug}-{i}";
        return slug;
    }

    // WC-48213
    private async Task<string> NewOrderNumber()
    {
        for (var i = 0; i < 20; i++)
        {
            var number = $"WC-{Random.Shared.Next(10000, 100000)}";
            if (!await _db.Invitations.AnyAsync(x => x.InvitationOrderNumber == number))
                return number;
        }
        return $"WC-{Guid.NewGuid().ToString("N")[..8].ToUpper()}";
    }
}