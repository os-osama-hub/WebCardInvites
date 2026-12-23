namespace WebCard1.Server.Dtos;

// بطاقة التصميم بالكتالوج
public class TemplateCardDto
{
    public int TemplateId { get; set; }
    public string TemplateName { get; set; } = "";
    public string TemplateCategory { get; set; } = "";
    public int? TemplateCategoryId { get; set; }
    public decimal TemplateBasePrice { get; set; }
    public string? TemplatePreviewImageUrl { get; set; }
}

// صفحة التصميم
public class TemplateDetailsDto : TemplateCardDto
{
    public List<string> TemplateFields { get; set; } = new();
    public List<FeatureDto> Features { get; set; } = new();
    public List<PackageDto> Packages { get; set; } = new();
}

public class FeatureDto
{
    public int FeatureId { get; set; }
    public string FeatureKey { get; set; } = "";
    public string FeatureNameAr { get; set; } = "";
    public bool FeatureIsPaid { get; set; }
    public decimal FeaturePrice { get; set; }
    public string? FeatureRequiresKey { get; set; }
}

public class PackageDto
{
    public int PackageId { get; set; }
    public string PackageNameAr { get; set; } = "";
    public string? PackageDescription { get; set; }
    public decimal PackagePrice { get; set; }
    public decimal? PackageOldPrice { get; set; }
    public List<string> PackageFeatureKeys { get; set; } = new();
}
// الأسعار العامة للصفحة الرئيسية
public class PricingDto
{
    public decimal PricingBasePrice { get; set; }
    public List<FeatureDto> PricingFeatures { get; set; } = new();
    public List<PackageDto> PricingPackages { get; set; } = new();
}