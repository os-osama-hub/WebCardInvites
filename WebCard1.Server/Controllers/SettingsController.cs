using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/settings")]
public class SettingsController : ControllerBase
{
    private readonly AppDbContext _db;

    public SettingsController(AppDbContext db) => _db = db;

    // GET api/settings ← الإعدادات العامة بس (بدون إيميلك)
    [HttpGet]
    public async Task<Dictionary<string, string>> GetPublic()
    {
        return await _db.SiteSettings.AsNoTracking()
            .Where(s => s.SiteSettingIsPublic)
            .ToDictionaryAsync(s => s.SiteSettingKey, s => s.SiteSettingValue);
    }
}