using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

// عملة + سعر صرفها مقابل الدينار (الأسعار الأساسية دايماً بالدينار)
public class Currency
{
    [Key, MaxLength(3)]
    public string CurrencyCode { get; set; } = "";          // JOD, SAR, USD...

    [Required, MaxLength(40)]
    public string CurrencyNameAr { get; set; } = "";        // ريال سعودي

    [Required, MaxLength(10)]
    public string CurrencySymbolAr { get; set; } = "";      // ر.س

    public decimal CurrencyRatePerJod { get; set; }         // كم وحدة = ١ دينار
    public decimal CurrencyRoundStep { get; set; } = 1;     // التقريب لفوق لأقرب كم
    public bool CurrencyIsActive { get; set; } = true;
    public int CurrencySortOrder { get; set; }
    public DateTime CurrencyUpdatedAt { get; set; } = DateTime.UtcNow;
}   