using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

// انلغى إنشاء الطلبات من الموقع: الدعوات صارت بتنعمل من الأدمن (دعوات الزباين)
[ApiController]
[Route("api/orders")]
[EnableRateLimiting("public")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public OrdersController(AppDbContext db) => _db = db;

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
}
