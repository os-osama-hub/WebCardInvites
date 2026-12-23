using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers;

// التصاميم اللي بتطلع بالصفحة الرئيسية:
// الواجهة (التلفونين، 2 بالزبط) + "تصاميم مختارة" (لحد 4)
// بتنحفظ كأرقام تصاميم بالإعدادات، فما بدها Migration
[ApiController]
public class HomeDesignsController : ControllerBase
{
    public const string HeroKey = "HomeHeroTemplates";
    public const string FeaturedKey = "HomeFeaturedTemplates";
    private const int HeroMax = 2, FeaturedMax = 4;

    private readonly AppDbContext _db;

    public HomeDesignsController(AppDbContext db) => _db = db;

    public record HomeDesignsDto(List<int> Hero, List<int> Featured);

    // GET api/home-designs ← للزبون: بس التصاميم الشغالة واللي قسمها ظاهر
    [HttpGet("api/home-designs")]
    public async Task<HomeDesignsDto> GetPublic()
    {
        var (hero, featured) = await ReadAsync();
        var visible = (await _db.Templates.AsNoTracking()
                .Where(t => t.TemplateIsActive && (t.Category == null || t.Category.CategoryIsVisible))
                .Select(t => t.TemplateId)
                .ToListAsync())
            .ToHashSet();

        return new HomeDesignsDto(hero.Where(visible.Contains).ToList(), featured.Where(visible.Contains).ToList());
    }

    // GET api/admin/home-designs ← للأدمن: الاختيار زي ما هو
    [Authorize]
    [HttpGet("api/admin/home-designs")]
    public async Task<HomeDesignsDto> GetAdmin()
    {
        var (hero, featured) = await ReadAsync();
        return new HomeDesignsDto(hero, featured);
    }

    // PUT api/admin/home-designs ← حفظ الاختيار
    [Authorize]
    [HttpPut("api/admin/home-designs")]
    public async Task<ActionResult<HomeDesignsDto>> Save(HomeDesignsDto dto)
    {
        var hero = (dto.Hero ?? new()).Distinct().ToList();
        var featured = (dto.Featured ?? new()).Distinct().ToList();
        if (hero.Count > HeroMax) return BadRequest($"الواجهة بتاخذ {HeroMax} تصاميم بس.");
        if (featured.Count > FeaturedMax) return BadRequest($"المختارة بتاخذ {FeaturedMax} تصاميم بس.");

        var ids = hero.Concat(featured).Distinct().ToList();
        var existing = await _db.Templates.Where(t => ids.Contains(t.TemplateId)).Select(t => t.TemplateId).ToListAsync();
        if (existing.Count != ids.Count) return BadRequest("في تصميم مش موجود.");

        await WriteAsync(HeroKey, "تصاميم الواجهة (بتتغير من صفحة التصاميم)", hero);
        await WriteAsync(FeaturedKey, "التصاميم المختارة (بتتغير من صفحة التصاميم)", featured);
        await _db.SaveChangesAsync();

        return new HomeDesignsDto(hero, featured);
    }

    // ===== مساعدة =====
    private async Task<(List<int> Hero, List<int> Featured)> ReadAsync()
    {
        var rows = await _db.SiteSettings.AsNoTracking()
            .Where(s => s.SiteSettingKey == HeroKey || s.SiteSettingKey == FeaturedKey)
            .ToDictionaryAsync(s => s.SiteSettingKey, s => s.SiteSettingValue);
        return (Parse(rows.GetValueOrDefault(HeroKey)), Parse(rows.GetValueOrDefault(FeaturedKey)));
    }

    private static List<int> Parse(string? value) =>
        (value ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(x => int.TryParse(x, out var n) ? n : 0)
            .Where(n => n > 0)
            .Distinct()
            .ToList();

    private async Task WriteAsync(string key, string label, List<int> ids)
    {
        var row = await _db.SiteSettings.FindAsync(key);
        if (row == null)
        {
            row = new SiteSetting { SiteSettingKey = key, SiteSettingLabelAr = label, SiteSettingIsPublic = false };
            _db.SiteSettings.Add(row);
        }
        row.SiteSettingValue = string.Join(",", ids);
    }
}
