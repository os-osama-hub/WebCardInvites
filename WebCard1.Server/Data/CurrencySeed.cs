using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Models;

namespace WebCard1.Server.Data;

// إعدادات جدول العملات + القيم المبدئية
// ⚠️ أسعار الصرف تقريبية، عدّلها من الأدمن (ويفضل أعلى شوي من السعر الحقيقي)
public static class CurrencySeed
{
    public static void Configure(ModelBuilder mb)
    {
        mb.Entity<Currency>(e =>
        {
            e.Property(x => x.CurrencyRatePerJod).HasPrecision(18, 4);
            e.Property(x => x.CurrencyRoundStep).HasPrecision(18, 2);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Currency_Rate", "[CurrencyRatePerJod] > 0");
                t.HasCheckConstraint("CK_Currency_Step", "[CurrencyRoundStep] > 0");
            });

            var d = new DateTime(2026, 11, 23, 0, 0, 0, DateTimeKind.Utc);
            e.HasData(
                C("JOD", "دينار أردني", "د.أ", 1m, 1m, 1, d),
                C("USD", "دولار أمريكي", "$", 1.41m, 1m, 2, d),
                C("SAR", "ريال سعودي", "ر.س", 5.30m, 1m, 3, d),
                C("AED", "درهم إماراتي", "د.إ", 5.18m, 1m, 4, d),
                C("KWD", "دينار كويتي", "د.ك", 0.435m, 0.5m, 5, d),
                C("QAR", "ريال قطري", "ر.ق", 5.14m, 1m, 6, d),
                C("BHD", "دينار بحريني", "د.ب", 0.532m, 0.5m, 7, d),
                C("OMR", "ريال عُماني", "ر.ع", 0.543m, 0.5m, 8, d),
                C("IQD", "دينار عراقي", "د.ع", 1850m, 500m, 9, d),
                C("EGP", "جنيه مصري", "ج.م", 70m, 5m, 10, d),
                C("MAD", "درهم مغربي", "د.م", 13m, 1m, 11, d),
                C("DZD", "دينار جزائري", "د.ج", 185m, 50m, 12, d),
                C("TND", "دينار تونسي", "د.ت", 4.2m, 0.5m, 13, d)
            );
        });
    }

    private static Currency C(string code, string name, string symbol, decimal rate, decimal step, int sort, DateTime d) => new()
    {
        CurrencyCode = code,
        CurrencyNameAr = name,
        CurrencySymbolAr = symbol,
        CurrencyRatePerJod = rate,
        CurrencyRoundStep = step,
        CurrencyIsActive = true,
        CurrencySortOrder = sort,
        CurrencyUpdatedAt = d
    };
}