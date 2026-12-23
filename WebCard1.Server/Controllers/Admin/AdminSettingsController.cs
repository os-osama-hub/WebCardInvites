using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using Microsoft.AspNetCore.Authorization;
namespace WebCard1.Server.Controllers.Admin;

[Authorize]
[ApiController]
[Route("api/admin/settings")]
public class AdminSettingsController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminSettingsController(AppDbContext db) => _db = db;

    // GET api/admin/settings ← كل الإعدادات
    [HttpGet]
    public async Task<List<SettingDto>> GetAll()
    {
        return await _db.SiteSettings.AsNoTracking()
            .OrderBy(s => s.SiteSettingKey)
            .Select(s => new SettingDto
            {
                SiteSettingKey = s.SiteSettingKey,
                SiteSettingLabelAr = s.SiteSettingLabelAr,
                SiteSettingValue = s.SiteSettingValue,
                SiteSettingIsPublic = s.SiteSettingIsPublic
            })
            .ToListAsync();
    }

    // PUT api/admin/settings/CliqAlias ← تعديل قيمة
    [HttpPut("{key}")]
    public async Task<ActionResult<SettingDto>> Update(string key, SettingUpdateDto dto)
    {
        var setting = await _db.SiteSettings.FindAsync(key);
        if (setting == null) return NotFound();

        setting.SiteSettingValue = dto.SiteSettingValue.Trim();
        await _db.SaveChangesAsync();

        return new SettingDto
        {
            SiteSettingKey = setting.SiteSettingKey,
            SiteSettingLabelAr = setting.SiteSettingLabelAr,
            SiteSettingValue = setting.SiteSettingValue,
            SiteSettingIsPublic = setting.SiteSettingIsPublic
        };
    }
}