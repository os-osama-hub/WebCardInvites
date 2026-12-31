using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

// POST api/form-requests ← فورم الطلب العام (/request): الزبون بيعبّي وبيبعت، وبيوصلك إشعار
[ApiController]
[Route("api/form-requests")]
[EnableRateLimiting("public")]
public class FormRequestsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly NotificationService _notifier;
    private readonly ILogger<FormRequestsController> _log;

    public FormRequestsController(AppDbContext db, NotificationService notifier, ILogger<FormRequestsController> log)
    {
        _db = db;
        _notifier = notifier;
        _log = log;
    }

    [HttpPost]
    public async Task<IActionResult> Create(FormRequestCreateDto dto)
    {
        // فخ البوتات: إذا انعبّى، منرجّع نجاح وهمي وما منحفظ اشي
        if (!string.IsNullOrWhiteSpace(dto.Website)) return StatusCode(201, new { ok = true });

        var t = await _db.Templates.AsNoTracking()
            .FirstOrDefaultAsync(x => x.TemplateId == dto.FormRequestTemplateId && x.TemplateIsActive);
        if (t == null) return BadRequest("اختار التصميم.");

        var name = dto.FormRequestCustomerName.Trim();
        if (name.Length < 2) return BadRequest("اكتب اسمك.");
        var phone = OrderRules.CleanPhone(dto.FormRequestCustomerPhone);
        if (phone == null) return BadRequest("رقم الواتساب مش صحيح.");

        var eventDate = dto.FormRequestEventDate!.Value.Date;
        if (eventDate < DateTime.Today) return BadRequest("تاريخ المناسبة لازم يكون بالمستقبل.");

        // خانات التصميم: بس الموجودة فيه، والمطلوبة لازم تتعبى
        var templateFields = JsonSerializer.Deserialize<List<string>>(t.TemplateFieldsJson) ?? new();
        var values = OrderRules.CleanValues(dto.FormRequestValues, templateFields);
        values.Remove(OrderRules.OgCustomKey);
        if (OrderRules.RequiredFields.Any(f => templateFields.Contains(f) && !values.ContainsKey(f)))
            return BadRequest("في خانات مطلوبة لسا فاضية.");
        foreach (var key in values.Keys.Where(k => k.EndsWith("Url")).ToList())
            if (!values[key].StartsWith("https://", StringComparison.OrdinalIgnoreCase)) values.Remove(key);

        string? V(string key) => values.TryGetValue(key, out var v) ? v : null;

        // ملخص للقائمة: مين أصحاب المناسبة
        var owners = V("GroomName") != null && V("BrideName") != null ? $"{V("GroomName")} و {V("BrideName")}"
            : V("BrideName") ?? (V("GradName") != null ? $"{V("GradName")} {V("GradFamily")}".Trim() : null)
            ?? name;
        var eventType = V("EventType") ?? (string.IsNullOrWhiteSpace(t.TemplateCategory) ? "مناسبة" : t.TemplateCategory);
        var time = V("TimeFrom");
        if (time != null && !TimeSpan.TryParse(time, out _)) time = null;

        // السعر: الأساسي + تأكيد الحضور + التهاني (بالدينار، بالسيرفر دايماً)
        var addOns = await AddOnPrices(_db);
        var total = t.TemplateBasePrice
            + (dto.FormRequestRsvp ? addOns.GetValueOrDefault(InvitationAddOns.Rsvp) : 0)
            + (dto.FormRequestWishes ? addOns.GetValueOrDefault(InvitationAddOns.Wishes) : 0);

        var notes = dto.FormRequestNotes?.Trim();

        var r = new FormRequest
        {
            FormRequestTemplateId = t.TemplateId,
            FormRequestTemplateName = t.TemplateName,
            FormRequestCustomerName = name,
            FormRequestCustomerPhone = phone,
            FormRequestValuesJson = JsonSerializer.Serialize(values),
            FormRequestEventType = Cut(eventType, 60),
            FormRequestOwnerNames = Cut(owners, 150),
            FormRequestEventDate = eventDate,
            FormRequestTimeFrom = time,
            FormRequestHallName = V("HallName") is { } hall ? Cut(hall, 150) : null,
            FormRequestMapUrl = V("MapUrl"),
            FormRequestRsvp = dto.FormRequestRsvp,
            FormRequestWishes = dto.FormRequestWishes,
            FormRequestTotalPrice = total,
            FormRequestPaymentMethod = string.Equals(dto.FormRequestPaymentMethod, "Transfer", StringComparison.OrdinalIgnoreCase)
                ? "Transfer" : "Cliq",
            FormRequestNotes = string.IsNullOrEmpty(notes) ? null : notes
        };

        _db.FormRequests.Add(r);
        await _db.SaveChangesAsync();

        // 🔔 إشعار على تلفونك (لو فشل، الطلب انحفظ وبيبيّن عندك عادي)
        try { await _notifier.NotifyNewFormRequestAsync(r, $"{Request.Scheme}://{Request.Host}"); }
        catch (Exception ex) { _log.LogWarning(ex, "ما وصل إشعار فورم الطلب {Id}", r.FormRequestId); }

        return StatusCode(201, new { ok = true });
    }

    private static string Cut(string s, int max) => s.Length > max ? s[..max] : s;

    // أسعار الإضافتين (rsvp و wishes) من جدول الميزات
    internal static Task<Dictionary<string, decimal>> AddOnPrices(AppDbContext db) =>
        db.Features.AsNoTracking()
            .Where(f => InvitationAddOns.Keys.Contains(f.FeatureKey))
            .ToDictionaryAsync(f => f.FeatureKey, f => f.FeaturePrice);
}
