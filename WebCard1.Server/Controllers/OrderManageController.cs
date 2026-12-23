using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers;

// إدارة الزبون لدعوته (قائمة الحضور والتهاني) عن طريق رابطه الخاص
[ApiController]
[Route("api/orders/{token:length(32)}")]
[EnableRateLimiting("public")]
public class OrderManageController : ControllerBase
{
    private readonly AppDbContext _db;

    public OrderManageController(AppDbContext db) => _db = db;

    // ================= قائمة الحضور =================

    // GET api/orders/{token}/rsvps
    [HttpGet("rsvps")]
    public async Task<ActionResult<RsvpListDto>> GetRsvps(string token)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "rsvp")) return NotFound();

        var list = await LoadRsvps(inv.InvitationId);

        return new RsvpListDto
        {
            RsvpTotalGuests = list.Where(r => r.RsvpIsAttending).Sum(r => r.RsvpGuestsCount),
            RsvpAttendingCount = list.Count(r => r.RsvpIsAttending),
            RsvpDeclinedCount = list.Count(r => !r.RsvpIsAttending),
            Rsvps = list.Select(r => new RsvpItemDto
            {
                RsvpId = r.RsvpId,
                RsvpGuestName = r.RsvpGuestName,
                RsvpGuestsCount = r.RsvpGuestsCount,
                RsvpIsAttending = r.RsvpIsAttending,
                RsvpCreatedAt = DateTime.SpecifyKind(r.RsvpCreatedAt, DateTimeKind.Utc)
            }).ToList()
        };
    }

    // DELETE api/orders/{token}/rsvps/12
    [HttpDelete("rsvps/{rsvpId:int}")]
    public async Task<IActionResult> DeleteRsvp(string token, int rsvpId)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "rsvp")) return NotFound();

        var rsvp = await _db.Rsvps.FirstOrDefaultAsync(r => r.RsvpId == rsvpId && r.InvitationId == inv.InvitationId);
        if (rsvp == null) return NotFound();

        _db.Rsvps.Remove(rsvp);
        await _db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    // GET api/orders/{token}/rsvps.csv ← ملف Excel
    [HttpGet("rsvps.csv")]
    public async Task<IActionResult> DownloadRsvps(string token)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "rsvp")) return NotFound();

        var list = await LoadRsvps(inv.InvitationId);
        var total = list.Where(r => r.RsvpIsAttending).Sum(r => r.RsvpGuestsCount);

        var sb = new StringBuilder();
        sb.AppendLine("الاسم,الرد,عدد الأشخاص,وقت التأكيد");
        foreach (var r in list)
        {
            var time = r.RsvpCreatedAt.AddHours(3).ToString("yyyy-MM-dd HH:mm"); // توقيت الأردن
            sb.AppendLine(string.Join(",",
                Csv(r.RsvpGuestName),
                r.RsvpIsAttending ? "حاضر" : "معتذر",
                r.RsvpIsAttending ? r.RsvpGuestsCount : 0,
                time));
        }
        sb.AppendLine($"المجموع,,{total},");

        // BOM عشان الإكسل يقرأ العربي صح
        var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray();
        return File(bytes, "text/csv; charset=utf-8", $"guests-{inv.InvitationSlug}.csv");
    }

    // ================= التهاني =================

    // GET api/orders/{token}/wishes ← كل التهاني (حتى المخفية)
    [HttpGet("wishes")]
    public async Task<ActionResult<List<WishManageDto>>> GetWishes(string token)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "wishes")) return NotFound();

        var wishes = await _db.Wishes.AsNoTracking()
            .Where(w => w.InvitationId == inv.InvitationId)
            .OrderByDescending(w => w.WishCreatedAt)
            .ToListAsync();

        return wishes.Select(ToDto).ToList();
    }

    // GET api/orders/{token}/wishes/settings ← التهاني ظاهرة على الدعوة ولا لأ
    [HttpGet("wishes/settings")]
    public async Task<ActionResult<WishSettingsDto>> GetWishSettings(string token)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "wishes")) return NotFound();

        return new WishSettingsDto { InvitationWishesHidden = inv.InvitationWishesHidden };
    }

    // PUT api/orders/{token}/wishes/settings ← إظهار / إخفاء كل التهاني عن الدعوة
    [HttpPut("wishes/settings")]
    public async Task<ActionResult<WishSettingsDto>> SaveWishSettings(string token, WishSettingsDto dto)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "wishes")) return NotFound();

        // LoadActive بيجيب نسخة للقراءة بس، فمنجيب نسخة للتعديل
        var tracked = await _db.Invitations.FirstAsync(i => i.InvitationId == inv.InvitationId);
        tracked.InvitationWishesHidden = dto.InvitationWishesHidden;
        await _db.SaveChangesAsync();

        return new WishSettingsDto { InvitationWishesHidden = tracked.InvitationWishesHidden };
    }

    // PATCH api/orders/{token}/wishes/7/toggle ← إخفاء / إظهار
    [HttpPatch("wishes/{wishId:int}/toggle")]
    public async Task<ActionResult<WishManageDto>> ToggleWish(string token, int wishId)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "wishes")) return NotFound();

        var wish = await _db.Wishes.FirstOrDefaultAsync(w => w.WishId == wishId && w.InvitationId == inv.InvitationId);
        if (wish == null) return NotFound();

        wish.WishIsVisible = !wish.WishIsVisible;
        await _db.SaveChangesAsync();
        return ToDto(wish);
    }

    // DELETE api/orders/{token}/wishes/7
    [HttpDelete("wishes/{wishId:int}")]
    public async Task<IActionResult> DeleteWish(string token, int wishId)
    {
        var inv = await LoadActive(token);
        if (inv == null || !Has(inv, "wishes")) return NotFound();

        var wish = await _db.Wishes.FirstOrDefaultAsync(w => w.WishId == wishId && w.InvitationId == inv.InvitationId);
        if (wish == null) return NotFound();

        _db.Wishes.Remove(wish);
        await _db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    // ================= مساعدة =================

    private Task<Invitation?> LoadActive(string token) =>
        _db.Invitations.AsNoTracking()
            .Include(i => i.Features)
            .FirstOrDefaultAsync(i => i.InvitationManageToken == token && i.InvitationStatus == InvitationStatus.Active);

    private Task<List<Rsvp>> LoadRsvps(int invitationId) =>
        _db.Rsvps.AsNoTracking()
            .Where(r => r.InvitationId == invitationId)
            .OrderByDescending(r => r.RsvpCreatedAt)
            .ToListAsync();

    private static bool Has(Invitation inv, string key) => inv.Features.Any(f => f.FeatureKey == key);

    private static WishManageDto ToDto(Wish w) => new()
    {
        WishId = w.WishId,
        WishGuestName = w.WishGuestName,
        WishMessage = w.WishMessage,
        WishIsVisible = w.WishIsVisible,
        WishCreatedAt = DateTime.SpecifyKind(w.WishCreatedAt, DateTimeKind.Utc)
    };

    // نص آمن للـ CSV (فواصل، علامات تنصيص، وحماية من معادلات الإكسل)
    private static string Csv(string s)
    {
        s ??= "";
        if (s.Length > 0 && "=+-@".Contains(s[0])) s = "'" + s;
        return "\"" + s.Replace("\"", "\"\"") + "\"";
    }
}