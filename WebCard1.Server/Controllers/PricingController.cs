using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/pricing")]
public class PricingController : ControllerBase
{
    private readonly AppDbContext _db;

    public PricingController(AppDbContext db) => _db = db;

    // GET api/pricing ← السعر الأساسي + الإضافات + الباقات
    [HttpGet]
    public async Task<PricingDto> Get()
    {
        // أرخص تصميم مفعّل = "ابتداءً من"
        var basePrice = await _db.Templates
            .Where(t => t.TemplateIsActive)
            .Select(t => (decimal?)t.TemplateBasePrice)
            .MinAsync() ?? 12;

        var features = await _db.Features.AsNoTracking()
            .Where(f => f.FeatureIsActive)
            .OrderBy(f => f.FeatureSortOrder)
            .ToListAsync();

        var packages = await _db.Packages.AsNoTracking()
            .Include(p => p.Features)
            .Where(p => p.PackageIsActive)
            .ToListAsync();

        return new PricingDto
        {
            PricingBasePrice = basePrice,
            PricingFeatures = features.Select(f => new FeatureDto
            {
                FeatureId = f.FeatureId,
                FeatureKey = f.FeatureKey,
                FeatureNameAr = f.FeatureNameAr,
                FeatureIsPaid = f.FeatureType == FeatureType.AddOn,
                FeaturePrice = f.FeaturePrice,
                FeatureRequiresKey = f.FeatureRequiresKey
            }).ToList(),
            PricingPackages = packages.Select(p => new PackageDto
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
}