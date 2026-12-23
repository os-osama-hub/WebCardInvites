using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

public class CurrencyDto
{
    public string CurrencyCode { get; set; } = "";
    public string CurrencyNameAr { get; set; } = "";
    public string CurrencySymbolAr { get; set; } = "";
    public decimal CurrencyRatePerJod { get; set; }
    public decimal CurrencyRoundStep { get; set; }
}

public class CountryDto
{
    public string CountryCode { get; set; } = "";
    public string CountryNameAr { get; set; } = "";
    public string CountryCurrencyCode { get; set; } = "";
    public bool CountryPaysByCliq { get; set; }
}

public class CurrencyCatalogDto
{
    public List<CountryDto> Countries { get; set; } = new();
    public List<CurrencyDto> Currencies { get; set; } = new();
}

// للأدمن
public class AdminCurrencyDto : CurrencyDto
{
    public bool CurrencyIsActive { get; set; }
    public int CurrencySortOrder { get; set; }
    public DateTime CurrencyUpdatedAt { get; set; }
}

public class CurrencyUpdateDto
{
    [Range(0.0001, 1000000, ErrorMessage = "سعر الصرف غير صحيح")]
    public decimal CurrencyRatePerJod { get; set; }

    [Range(0.01, 100000, ErrorMessage = "خطوة التقريب غير صحيحة")]
    public decimal CurrencyRoundStep { get; set; }

    public bool CurrencyIsActive { get; set; }
}