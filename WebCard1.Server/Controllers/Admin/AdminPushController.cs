using System.Security.Claims;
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
[Route("api/admin/push")]
public class AdminPushController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly VapidKeyStore _keys;
    private readonly NotificationService _notifier;

    public AdminPushController(AppDbContext db, VapidKeyStore keys, NotificationService notifier)
    {
        _db = db;
        _keys = keys;
        _notifier = notifier;
    }

    // GET api/admin/push/public-key ← المفتاح العام (المتصفح بيحتاجه للاشتراك)
    [HttpGet("public-key")]
    public PushKeyDto PublicKey() => new() { PushPublicKey = _keys.Get().PublicKey };

    // POST api/admin/push/subscribe ← تسجيل هالجهاز للإشعارات
    [HttpPost("subscribe")]
    public async Task<IActionResult> Subscribe(PushSubscribeDto dto)
    {
        var adminId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var existing = await _db.AdminPushSubscriptions
            .FirstOrDefaultAsync(s => s.AdminPushSubscriptionEndpoint == dto.PushEndpoint);

        if (existing == null)
        {
            _db.AdminPushSubscriptions.Add(new AdminPushSubscription
            {
                AdminUserId = adminId,
                AdminPushSubscriptionEndpoint = dto.PushEndpoint,
                AdminPushSubscriptionP256dh = dto.PushP256dh,
                AdminPushSubscriptionAuth = dto.PushAuth
            });
        }
        else
        {
            existing.AdminUserId = adminId;
            existing.AdminPushSubscriptionP256dh = dto.PushP256dh;
            existing.AdminPushSubscriptionAuth = dto.PushAuth;
        }

        await _db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    // POST api/admin/push/test ← إشعار تجربة
    [HttpPost("test")]
    public async Task<PushTestResultDto> Test()
    {
        var sent = await _notifier.SendPushToAdminsAsync(
            "🔔 تجربة",
            "الإشعارات شغالة ✅",
            $"{Request.Scheme}://{Request.Host}/admin");

        return new PushTestResultDto { PushSentCount = sent };
    }
}