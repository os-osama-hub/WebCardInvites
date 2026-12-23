using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/templates")]
public class TemplatesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly InvitationRenderer _renderer;

    public TemplatesController(AppDbContext db, InvitationRenderer renderer)
    {
        _db = db;
        _renderer = renderer;
    }

    // GET api/templates ← التصاميم المفعّلة بس
    [HttpGet]
    public async Task<List<TemplateCardDto>> GetAll()
    {
        return await _db.Templates.AsNoTracking()
            .Where(t => t.TemplateIsActive && (t.Category == null || t.Category.CategoryIsVisible)) // القسم المخفي بتختفي تصاميمه
            .OrderByDescending(t => t.TemplateCreatedAt)
            .Select(t => new TemplateCardDto
            {
                TemplateId = t.TemplateId,
                TemplateName = t.TemplateName,
                TemplateCategory = t.Category != null ? t.Category.CategoryName : t.TemplateCategory,
                TemplateCategoryId = t.CategoryId,
                TemplateBasePrice = t.TemplateBasePrice,
                TemplatePreviewImageUrl = t.TemplatePreviewImageUrl
            })
            .ToListAsync();
    }

    // GET api/templates/4 ← تفاصيل تصميم مع الميزات والباقات
    [HttpGet("{id:int}")]
    public async Task<ActionResult<TemplateDetailsDto>> Get(int id)
    {
        var t = await _db.Templates.AsNoTracking()
            .Include(x => x.Features)
            .FirstOrDefaultAsync(x => x.TemplateId == id && x.TemplateIsActive);

        if (t == null) return NotFound();

        var features = t.Features
            .Where(f => f.FeatureIsActive)
            .OrderBy(f => f.FeatureSortOrder)
            .ToList();
        var keys = features.Select(f => f.FeatureKey).ToHashSet();

        // الباقة بتظهر بس إذا كل ميزاتها موجودة بهالتصميم
        var packages = await _db.Packages.AsNoTracking()
            .Include(p => p.Features)
            .Where(p => p.PackageIsActive)
            .ToListAsync();

        return new TemplateDetailsDto
        {
            TemplateId = t.TemplateId,
            TemplateName = t.TemplateName,
            TemplateCategory = t.TemplateCategory,
            TemplateCategoryId = t.CategoryId,
            TemplateBasePrice = t.TemplateBasePrice,
            TemplatePreviewImageUrl = t.TemplatePreviewImageUrl,
            TemplateFields = JsonSerializer.Deserialize<List<string>>(t.TemplateFieldsJson) ?? new(),
            Features = features.Select(f => new FeatureDto
            {
                FeatureId = f.FeatureId,
                FeatureKey = f.FeatureKey,
                FeatureNameAr = f.FeatureNameAr,
                FeatureIsPaid = f.FeatureType == FeatureType.AddOn,
                FeaturePrice = f.FeaturePrice,
                FeatureRequiresKey = f.FeatureRequiresKey
            }).ToList(),
            Packages = packages
                .Where(p => p.Features.All(f => keys.Contains(f.FeatureKey)))
                .Select(p => new PackageDto
                {
                    PackageId = p.PackageId,
                    PackageNameAr = p.PackageNameAr,
                    PackageDescription = p.PackageDescription,
                    PackagePrice = p.PackagePrice,
                    PackageOldPrice = p.PackageOldPrice,
                    PackageFeatureKeys = p.Features.Select(f => f.FeatureKey).ToList()
                }).ToList()
        };
    }

    // POST api/templates/4/preview ← معاينة الزبون ببياناته + علامة مائية
    [HttpPost("{id:int}/preview")]
    [EnableRateLimiting("preview")]
    public async Task<IActionResult> LivePreview(int id, LivePreviewDto dto)
    {
        var t = await _db.Templates.AsNoTracking()
            .Include(x => x.Features)
            .FirstOrDefaultAsync(x => x.TemplateId == id && x.TemplateIsActive);

        if (t == null) return NotFound();

        var templateFields = JsonSerializer.Deserialize<List<string>>(t.TemplateFieldsJson) ?? new();
        var values = OrderRules.CleanValues(dto.PreviewValues, templateFields);

        // اللي لسا ما انكتب منعرضه ببيانات تجريبية
        foreach (var key in OrderRules.PreviewDefaults)
            if (!values.ContainsKey(key) && InvitationRenderer.SampleValues.TryGetValue(key, out var sample))
                values[key] = sample;

        var templateKeys = t.Features.Select(f => f.FeatureKey).ToHashSet();
        var features = (dto.PreviewFeatureKeys ?? new()).Where(templateKeys.Contains).ToList();

        var html = await _renderer.RenderAsync(new RenderRequest(
            t.TemplateFolderName,
            values,
            dto.PreviewEventDate ?? DateTime.Today.AddDays(30),
            features,
            "preview",
            IsPreview: true,
            "",
            $"{Request.Scheme}://{Request.Host}",
            t.TemplatePreviewImageUrl,
            SkipIntro: true));

        return html == null
            ? NotFound()
            : Content(PreviewWatermark.Inject(html), "text/html; charset=utf-8");
    }
}