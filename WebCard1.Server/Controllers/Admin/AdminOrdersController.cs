using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers.Admin;

[Authorize]
[ApiController]
[Route("api/admin/orders")]
public class AdminOrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly InvitationRenderer _renderer;
    private readonly NotificationService _notifier;
    private readonly string _proofsRoot;
    private readonly string _uploadsRoot;

    public AdminOrdersController(AppDbContext db, InvitationRenderer renderer, NotificationService notifier, IWebHostEnvironment env)
    {
        _db = db;
        _renderer = renderer;
        _notifier = notifier;
        _proofsRoot = Path.Combine(env.ContentRootPath, "Storage", "Proofs");
        _uploadsRoot = Path.Combine(env.ContentRootPath, "Storage", "Uploads");
    }

    // GET api/admin/orders?status=PaymentSubmitted
    [HttpGet]
    public async Task<List<AdminOrderListDto>> GetAll([FromQuery] string? status)
    {
        var q = _db.Invitations.AsNoTracking().Include(i => i.Template).AsQueryable();

        if (!string.IsNullOrEmpty(status) && Enum.TryParse<InvitationStatus>(status, out var st))
            q = q.Where(i => i.InvitationStatus == st);

        var list = await q
            .OrderByDescending(i => i.InvitationPaymentSubmittedAt ?? i.InvitationCreatedAt)
            .Take(200)
            .ToListAsync();

        var symbols = await Symbols();
        return list.Select(i => Fill(new AdminOrderListDto(), i, symbols)).ToList();
    }

    // GET api/admin/orders/counts ← كم طلب بكل حالة
    [HttpGet("counts")]
    public async Task<Dictionary<string, int>> Counts()
    {
        var groups = await _db.Invitations
            .GroupBy(i => i.InvitationStatus)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToListAsync();

        return groups.ToDictionary(g => g.Key.ToString(), g => g.Count);
    }

    // GET api/admin/orders/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminOrderDetailsDto>> Get(int id)
    {
        var inv = await Load(id);
        return inv == null ? NotFound() : ToDetails(inv, await Symbols());
    }

    // GET api/admin/orders/5/proof ← صورة الوصل (للأدمن بس)
    [HttpGet("{id:int}/proof")]
    public async Task<IActionResult> Proof(int id)
    {
        var name = await _db.Invitations
            .Where(i => i.InvitationId == id)
            .Select(i => i.InvitationPaymentProofUrl)
            .FirstOrDefaultAsync();

        if (string.IsNullOrEmpty(name)) return NotFound();

        var path = Path.Combine(_proofsRoot, Path.GetFileName(name));
        if (!System.IO.File.Exists(path)) return NotFound();

        var type = Path.GetExtension(path).ToLowerInvariant() switch
        {
            ".png" => "image/png",
            ".webp" => "image/webp",
            _ => "image/jpeg"
        };
        return PhysicalFile(path, type);
    }

    // GET api/admin/orders/5/preview ← شوف الدعوة قبل ما تأكدها
    [HttpGet("{id:int}/preview")]
    public async Task<IActionResult> Preview(int id)
    {
        var inv = await Load(id);
        if (inv == null) return NotFound();

        var html = await _renderer.RenderAsync(new RenderRequest(
            inv.Template.TemplateFolderName,
            ReadValues(inv),
            inv.InvitationEventDate,
            inv.Features.Select(f => f.FeatureKey).ToList(),
            inv.InvitationSlug,
            IsPreview: true,
            inv.InvitationRsvpWhatsAppNumber,
            $"{Request.Scheme}://{Request.Host}",
            inv.Template.TemplatePreviewImageUrl));

        return html == null ? NotFound() : Content(html, "text/html; charset=utf-8");
    }

    // PUT api/admin/orders/5 ← تعديل بيانات الدعوة (أي حالة، والسعر ما بيتغير)
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminOrderDetailsDto>> Update(int id, AdminOrderUpdateDto dto)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();

        var (error, edit) = await Validate(inv, dto);
        if (error != null) return BadRequest(error);

        // الرابط: لازم يكون مش مأخوذ (غير هالدعوة)
        if (edit!.Slug != inv.InvitationSlug &&
            await _db.Invitations.AnyAsync(i => i.InvitationSlug == edit.Slug && i.InvitationId != inv.InvitationId))
            return Conflict("رابط الدعوة مأخوذ، اختار غيره.");

        inv.InvitationSlug = edit.Slug;
        inv.InvitationCustomerName = edit.CustomerName;
        inv.InvitationCustomerPhone = edit.CustomerPhone;
        inv.InvitationEventDate = edit.EventDate;
        inv.InvitationFieldValuesJson = JsonSerializer.Serialize(edit.Values);
        inv.InvitationRsvpWhatsAppNumber = edit.RsvpWhatsApp;
        inv.Features.Clear();
        inv.Features.AddRange(edit.Features);
        inv.InvitationUpdatedAt = DateTime.UtcNow;

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("ما انحفظ التعديل، يمكن الرابط انأخذ. جرّب رابط ثاني.");
        }

        return ToDetails(inv, await Symbols());
    }

    // POST api/admin/orders/5/preview-edit ← معاينة التعديلات قبل الحفظ
    [HttpPost("{id:int}/preview-edit")]
    public async Task<IActionResult> PreviewEdit(int id, AdminOrderUpdateDto dto)
    {
        var inv = await Load(id);
        if (inv == null) return NotFound();

        var (error, edit) = await Validate(inv, dto, forPreview: true);
        if (error != null) return BadRequest(error);

        var html = await _renderer.RenderAsync(new RenderRequest(
            inv.Template.TemplateFolderName,
            edit!.Values,
            edit.EventDate,
            edit.Features.Select(f => f.FeatureKey).ToList(),
            edit.Slug,
            IsPreview: true,
            edit.RsvpWhatsApp,
            $"{Request.Scheme}://{Request.Host}",
            inv.Template.TemplatePreviewImageUrl));

        return html == null ? NotFound() : Content(html, "text/html; charset=utf-8");
    }

    // POST api/admin/orders/5/approve ← تأكيد الدفع وتفعيل الدعوة
    [HttpPost("{id:int}/approve")]
    public async Task<ActionResult<AdminOrderDetailsDto>> Approve(int id)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();

        if (inv.InvitationStatus == InvitationStatus.Active)
            return BadRequest("الطلب مفعّل أصلاً.");

        inv.InvitationStatus = InvitationStatus.Active;
        inv.InvitationActivatedAt = DateTime.UtcNow;
        inv.InvitationAdminNote = null;
        await _db.SaveChangesAsync();

        // 📧 إيميل للزبون فيه رابط دعوته
        await _notifier.NotifyApprovedAsync(inv, $"{Request.Scheme}://{Request.Host}");
        return ToDetails(inv, await Symbols());
    }

    // POST api/admin/orders/5/reject ← رفض (التحويل ما وصل مثلاً)
    [HttpPost("{id:int}/reject")]
    public async Task<ActionResult<AdminOrderDetailsDto>> Reject(int id, AdminRejectDto dto)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();

        if (inv.InvitationStatus is not (InvitationStatus.PaymentSubmitted or InvitationStatus.PendingPayment))
            return BadRequest("ما بتقدر ترفض طلب بهالحالة.");

        inv.InvitationStatus = InvitationStatus.Rejected;
        inv.InvitationAdminNote = string.IsNullOrWhiteSpace(dto.AdminRejectNote) ? null : dto.AdminRejectNote.Trim();
        await _db.SaveChangesAsync();

        return ToDetails(inv, await Symbols());
    }

    // POST api/admin/orders/5/suspend ← إيقاف دعوة مفعّلة (الرابط بيوقف، والبيانات بتضل)
    [HttpPost("{id:int}/suspend")]
    public async Task<ActionResult<AdminOrderDetailsDto>> Suspend(int id)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();

        if (inv.InvitationStatus != InvitationStatus.Active)
            return BadRequest("بس الدعوة المفعّلة بتنوقف.");

        inv.InvitationStatus = InvitationStatus.Suspended;
        await _db.SaveChangesAsync();
        return ToDetails(inv, await Symbols());
    }

    // POST api/admin/orders/5/resume ← رجوع تفعيل دعوة موقوفة
    [HttpPost("{id:int}/resume")]
    public async Task<ActionResult<AdminOrderDetailsDto>> Resume(int id)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();

        if (inv.InvitationStatus != InvitationStatus.Suspended)
            return BadRequest("هالدعوة مش موقوفة.");

        inv.InvitationStatus = InvitationStatus.Active;
        await _db.SaveChangesAsync();
        return ToDetails(inv, await Symbols());
    }

    // DELETE api/admin/orders/5?confirm=WC-11742 ← حذف نهائي للطلب مع الحضور والتهاني والملفات
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, [FromQuery] string? confirm)
    {
        var inv = await _db.Invitations.FirstOrDefaultAsync(i => i.InvitationId == id);
        if (inv == null) return NotFound();

        // لازم رقم الطلب يتكتب صح، عشان ما ينحذف طلب حقيقي بالغلط
        if (!string.Equals(confirm?.Trim(), inv.InvitationOrderNumber, StringComparison.OrdinalIgnoreCase))
            return BadRequest("رقم الطلب مش مطابق.");

        // الملفات اللي رفعها الزبون (صور، صوت، صورة المعاينة) والإيصال
        var files = new List<string>();
        try
        {
            var values = JsonSerializer.Deserialize<Dictionary<string, string>>(inv.InvitationFieldValuesJson) ?? new();
            foreach (var v in values.Values)
                if (v != null && v.StartsWith("/uploads/") && !v.Contains(".."))
                    files.Add(Path.Combine(_uploadsRoot, Path.GetFileName(v)));
        }
        catch (JsonException) { }
        if (!string.IsNullOrEmpty(inv.InvitationPaymentProofUrl))
            files.Add(Path.Combine(_proofsRoot, Path.GetFileName(inv.InvitationPaymentProofUrl)));

        _db.Invitations.Remove(inv);   // الحضور والتهاني بينحذفوا معها (Cascade)
        await _db.SaveChangesAsync();

        foreach (var f in files)
        {
            try { if (System.IO.File.Exists(f)) System.IO.File.Delete(f); } catch { }
        }
        return NoContent();
    }

    // ===== مساعدة =====
    private record EditData(string Slug, string CustomerName, string CustomerPhone, DateTime EventDate,
        Dictionary<string, string> Values, List<Feature> Features, string? RsvpWhatsApp);

    // نفس قواعد الطلب الجديد، بس بدون السعر
    private async Task<(string? Error, EditData? Data)> Validate(Invitation inv, AdminOrderUpdateDto dto, bool forPreview = false)
    {
        var slug = dto.OrderSlug.Trim().ToLowerInvariant();
        if (!OrderRules.IsValidSlug(slug))
            return ("رابط الدعوة لازم يكون حروف إنجليزية صغيرة وأرقام وشرطة (-) بس.", null);

        var phone = OrderRules.CleanPhone(dto.OrderCustomerPhone);
        if (phone == null && !forPreview) return ("رقم واتساب الزبون مش صحيح.", null);

        var templateFields = JsonSerializer.Deserialize<List<string>>(inv.Template.TemplateFieldsJson) ?? new();
        var values = OrderRules.CleanValues(dto.OrderValues, templateFields);
        if (!forPreview)
            foreach (var required in OrderRules.RequiredFields.Where(templateFields.Contains))
                if (!values.ContainsKey(required))
                    return ("في خانات مطلوبة فاضية.", null);

        // الميزات: بس اللي بهالتصميم، والمعتمدة على غيرها بتنشال إذا الأساسية مش موجودة
        var templateFeatures = inv.Template.Features.Where(f => f.FeatureIsActive).ToDictionary(f => f.FeatureKey);
        var chosen = new HashSet<string>(dto.OrderFeatureKeys.Where(templateFeatures.ContainsKey));
        foreach (var key in chosen.ToList())
        {
            var requires = templateFeatures[key].FeatureRequiresKey;
            if (requires != null && !chosen.Contains(requires)) chosen.Remove(key);
        }

        return (null, new EditData(
            slug,
            dto.OrderCustomerName.Trim(),
            phone ?? inv.InvitationCustomerPhone,
            dto.OrderEventDate!.Value.Date,
            values,
            chosen.Select(k => templateFeatures[k]).ToList(),
            null)); // انلغى واتساب الحضور
    }

    private Task<Invitation?> Load(int id, bool tracking = false)
    {
        var q = _db.Invitations
            .Include(i => i.Template).ThenInclude(t => t.Features)
            .Include(i => i.Features)
            .Include(i => i.Package)
            .AsQueryable();
        if (!tracking) q = q.AsNoTracking();
        return q.FirstOrDefaultAsync(i => i.InvitationId == id);
    }

    private static Dictionary<string, string> ReadValues(Invitation inv)
    {
        try { return JsonSerializer.Deserialize<Dictionary<string, string>>(inv.InvitationFieldValuesJson) ?? new(); }
        catch (JsonException) { return new(); }
    }

    private static DateTime Utc(DateTime d) => DateTime.SpecifyKind(d, DateTimeKind.Utc);
    private static DateTime? Utc(DateTime? d) => d == null ? null : DateTime.SpecifyKind(d.Value, DateTimeKind.Utc);

    // رموز العملات (ر.س، $...) لعرض المبالغ
    private Task<Dictionary<string, string>> Symbols() =>
        _db.Currencies.AsNoTracking().ToDictionaryAsync(c => c.CurrencyCode, c => c.CurrencySymbolAr);

    private static T Fill<T>(T dto, Invitation i, Dictionary<string, string> symbols) where T : AdminOrderListDto
    {
        dto.OrderId = i.InvitationId;
        dto.OrderNumber = i.InvitationOrderNumber;
        dto.OrderStatus = i.InvitationStatus.ToString();
        dto.OrderCustomerName = i.InvitationCustomerName;
        dto.OrderCustomerPhone = i.InvitationCustomerPhone;
        dto.OrderSlug = i.InvitationSlug;
        dto.OrderTemplateName = i.Template.TemplateName;
        dto.OrderTotalPrice = i.InvitationTotalPrice;
        dto.OrderEventDate = i.InvitationEventDate;
        dto.OrderCreatedAt = Utc(i.InvitationCreatedAt);
        dto.OrderPaymentSubmittedAt = Utc(i.InvitationPaymentSubmittedAt);
        dto.OrderPaymentMethod = i.InvitationPaymentMethod.ToString();
        dto.OrderCountryCode = i.InvitationCountryCode;
        dto.OrderCurrencyCode = i.InvitationCurrencyCode;
        dto.OrderCurrencySymbol = symbols.GetValueOrDefault(i.InvitationCurrencyCode) ?? i.InvitationCurrencyCode;
        dto.OrderAmountInCurrency = OrderMoney.Amount(i);
        return dto;
    }

    private static AdminOrderDetailsDto ToDetails(Invitation i, Dictionary<string, string> symbols)
    {
        var dto = Fill(new AdminOrderDetailsDto(), i, symbols);
        dto.OrderCustomerEmail = i.InvitationCustomerEmail;
        dto.OrderValues = ReadValues(i);
        dto.OrderFeatureKeys = i.Features.OrderBy(f => f.FeatureSortOrder).Select(f => f.FeatureKey).ToList();
        dto.OrderFeatureNames = i.Features.OrderBy(f => f.FeatureSortOrder).Select(f => f.FeatureNameAr).ToList();
        dto.OrderPackageName = i.Package?.PackageNameAr;
        dto.OrderRsvpWhatsApp = i.InvitationRsvpWhatsAppNumber;
        dto.OrderManageToken = i.InvitationManageToken;
        dto.OrderHasProof = !string.IsNullOrEmpty(i.InvitationPaymentProofUrl);
        dto.OrderAdminNote = i.InvitationAdminNote;
        dto.OrderActivatedAt = Utc(i.InvitationActivatedAt);
        dto.OrderCountryNameAr = CountryCatalog.Find(i.InvitationCountryCode)?.NameAr ?? "";
        dto.OrderRateUsed = i.InvitationRateUsed;
        dto.OrderTransferSenderName = i.InvitationTransferSenderName;
        dto.OrderTransferMtcn = i.InvitationTransferMtcn;
        dto.OrderTemplateId = i.TemplateId;
        dto.OrderUpdatedAt = Utc(i.InvitationUpdatedAt);
        try { dto.OrderTemplateFields = JsonSerializer.Deserialize<List<string>>(i.Template.TemplateFieldsJson) ?? new(); }
        catch (JsonException) { dto.OrderTemplateFields = new(); }
        dto.OrderAvailableFeatures = i.Template.Features
            .Where(f => f.FeatureIsActive)
            .OrderBy(f => f.FeatureSortOrder)
            .Select(f => new FeatureDto
            {
                FeatureId = f.FeatureId,
                FeatureKey = f.FeatureKey,
                FeatureNameAr = f.FeatureNameAr,
                FeatureIsPaid = f.FeatureType == FeatureType.AddOn,
                FeaturePrice = f.FeaturePrice,
                FeatureRequiresKey = f.FeatureRequiresKey
            })
            .ToList();
        return dto;
    }
}