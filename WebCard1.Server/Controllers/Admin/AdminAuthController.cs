using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers.Admin;

[ApiController]
[Route("api/admin/auth")]
public class AdminAuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly PasswordHasher<AdminUser> _hasher = new();

    public AdminAuthController(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    // GET api/admin/auth/status ← هل لازم نعمل أول حساب؟
    [HttpGet("status")]
    [AllowAnonymous]
    public async Task<AdminAuthStatusDto> Status()
    {
        return new AdminAuthStatusDto { AdminNeedsSetup = !await _db.AdminUsers.AnyAsync() };
    }

    // POST api/admin/auth/setup ← أول حساب أدمن (مرة وحدة بس)
    [HttpPost("setup")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AdminMeDto>> Setup(AdminSetupDto dto)
    {
        if (await _db.AdminUsers.AnyAsync())
            return BadRequest("في حساب أدمن موجود. سجّل دخول.");

        var setupKey = _config["Admin:SetupKey"] ?? "";
        if (setupKey.Length < 12)
            return BadRequest("حط SetupKey طويل (12 حرف على الأقل) بملف appsettings.json.");

        // مقارنة آمنة (ما بتكشف المفتاح من سرعة الرد)
        var a = Encoding.UTF8.GetBytes(setupKey);
        var b = Encoding.UTF8.GetBytes(dto.AdminSetupKey);
        if (a.Length != b.Length || !CryptographicOperations.FixedTimeEquals(a, b))
            return Unauthorized("مفتاح الإعداد غلط.");

        var user = new AdminUser { AdminUserName = dto.AdminUserName.Trim() };
        user.AdminUserPasswordHash = _hasher.HashPassword(user, dto.AdminPassword);
        user.AdminUserLastLoginAt = DateTime.UtcNow;

        _db.AdminUsers.Add(user);
        await _db.SaveChangesAsync();

        await SignInAsync(user);
        return new AdminMeDto { AdminUserName = user.AdminUserName };
    }

    // POST api/admin/auth/login
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AdminMeDto>> Login(AdminLoginDto dto)
    {
        var user = await _db.AdminUsers.FirstOrDefaultAsync(u => u.AdminUserName == dto.AdminUserName.Trim());
        if (user == null)
            return Unauthorized("اسم المستخدم أو كلمة السر غلط.");

        var result = _hasher.VerifyHashedPassword(user, user.AdminUserPasswordHash, dto.AdminPassword);
        if (result == PasswordVerificationResult.Failed)
            return Unauthorized("اسم المستخدم أو كلمة السر غلط.");

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
            user.AdminUserPasswordHash = _hasher.HashPassword(user, dto.AdminPassword);

        user.AdminUserLastLoginAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        await SignInAsync(user);
        return new AdminMeDto { AdminUserName = user.AdminUserName };
    }

    // POST api/admin/auth/logout
    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok(new { ok = true });
    }

    // GET api/admin/auth/me ← مين مسجّل دخول؟ (401 إذا ولا حدا)
    [HttpGet("me")]
    [Authorize]
    public ActionResult<AdminMeDto> Me()
    {
        return new AdminMeDto { AdminUserName = User.Identity?.Name ?? "" };
    }

    private Task SignInAsync(AdminUser user)
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.AdminUserId.ToString()),
            new Claim(ClaimTypes.Name, user.AdminUserName),
            new Claim(ClaimTypes.Role, "Admin")
        };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);

        return HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            new AuthenticationProperties { IsPersistent = true });
    }
}