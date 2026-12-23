using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/i/{slug}")]
[EnableRateLimiting("public")] // حد للطلبات من نفس الجهاز
public class PublicInvitationController : ControllerBase
{
    private readonly AppDbContext _db;
    private const int MaxRsvpsPerInvitation = 2000;
    private const int MaxWishesPerInvitation = 2000;

    public PublicInvitationController(AppDbContext db) => _db = db;

    // POST api/i/ahmad-sara/rsvp ← تأكيد حضور (للي اختاروا "رابط قائمة الحضور")
    [HttpPost("rsvp")]
    public async Task<IActionResult> CreateRsvp(string slug, RsvpCreateDto dto)
    {
        if (!string.IsNullOrEmpty(dto.RsvpWebsite)) return Ok(); // بوت، منتجاهله بهدوء

        var inv = await LoadActive(slug);
        if (inv == null || !Has(inv, "rsvp")) return NotFound();

        if (await _db.Rsvps.CountAsync(r => r.InvitationId == inv.InvitationId) >= MaxRsvpsPerInvitation)
            return BadRequest("تم الوصول للحد الأقصى.");

        _db.Rsvps.Add(new Rsvp
        {
            InvitationId = inv.InvitationId,
            RsvpGuestName = dto.RsvpGuestName.Trim(),
            RsvpIsAttending = dto.RsvpIsAttending,
            RsvpGuestsCount = dto.RsvpIsAttending ? dto.RsvpGuestsCount : 1
        });

        var wish = dto.RsvpWish?.Trim();
        if (!string.IsNullOrEmpty(wish) && Has(inv, "wishes"))
        {
            _db.Wishes.Add(new Wish
            {
                InvitationId = inv.InvitationId,
                WishGuestName = dto.RsvpGuestName.Trim(),
                WishMessage = wish
            });
        }

        await _db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    // GET api/i/ahmad-sara/wishes ← التهاني اللي بتظهر بالدعوة
    [HttpGet("wishes")]
    public async Task<ActionResult<List<WishPublicDto>>> GetWishes(string slug)
    {
        var inv = await LoadActive(slug, tracking: false);
        if (inv == null || !Has(inv, "wishes")) return NotFound();

        // الزبون مخلّي التهاني خاصة إله: الدعوة بتستقبل بس ما بتعرض
        if (inv.InvitationWishesHidden) return new List<WishPublicDto>();

        var wishes = await _db.Wishes.AsNoTracking()
            .Where(w => w.InvitationId == inv.InvitationId && w.WishIsVisible)
            .OrderByDescending(w => w.WishCreatedAt)
            .Take(100)
            .Select(w => new WishPublicDto
            {
                WishGuestName = w.WishGuestName,
                WishMessage = w.WishMessage,
                WishCreatedAt = DateTime.SpecifyKind(w.WishCreatedAt, DateTimeKind.Utc)
            })
            .ToListAsync();

        return wishes;
    }

    // POST api/i/ahmad-sara/wishes ← تهنئة لحالها
    [HttpPost("wishes")]
    public async Task<IActionResult> CreateWish(string slug, WishCreateDto dto)
    {
        if (!string.IsNullOrEmpty(dto.WishWebsite)) return Ok(); // بوت

        var inv = await LoadActive(slug);
        if (inv == null || !Has(inv, "wishes")) return NotFound();

        if (await _db.Wishes.CountAsync(w => w.InvitationId == inv.InvitationId) >= MaxWishesPerInvitation)
            return BadRequest("تم الوصول للحد الأقصى.");

        _db.Wishes.Add(new Wish
        {
            InvitationId = inv.InvitationId,
            WishGuestName = dto.WishGuestName.Trim(),
            WishMessage = dto.WishMessage.Trim()
        });

        await _db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    // ===== مساعدة =====
    private Task<Invitation?> LoadActive(string slug, bool tracking = true)
    {
        var s = slug.Trim().ToLowerInvariant();
        var q = _db.Invitations.Include(i => i.Features).AsQueryable();
        if (!tracking) q = q.AsNoTracking();
        return q.FirstOrDefaultAsync(i => i.InvitationSlug == s && i.InvitationStatus == InvitationStatus.Active);
    }

    private static bool Has(Invitation inv, string key) => inv.Features.Any(f => f.FeatureKey == key);
}