namespace WebCard1.Server.Services;

public record CountryInfo(string Code, string NameAr, string CurrencyCode);

// الدول وعملة كل وحدة (الأردن بس بيدفع CliQ، الباقي حوالة)
public static class CountryCatalog
{
    public const string Jordan = "JO";
    public const string Other = "XX";

    public static readonly IReadOnlyList<CountryInfo> All = new List<CountryInfo>
    {
        new("JO", "الأردن", "JOD"),
        new("PS", "فلسطين", "JOD"),
        new("SA", "السعودية", "SAR"),
        new("AE", "الإمارات", "AED"),
        new("KW", "الكويت", "KWD"),
        new("QA", "قطر", "QAR"),
        new("BH", "البحرين", "BHD"),
        new("OM", "عُمان", "OMR"),
        new("IQ", "العراق", "IQD"),
        new("EG", "مصر", "EGP"),
        new("MA", "المغرب", "MAD"),
        new("DZ", "الجزائر", "DZD"),
        new("TN", "تونس", "TND"),
        new("SY", "سوريا", "USD"),
        new("LB", "لبنان", "USD"),
        new("SD", "السودان", "USD"),
        new("YE", "اليمن", "USD"),
        new("LY", "ليبيا", "USD"),
        new("MR", "موريتانيا", "USD"),
        new("SO", "الصومال", "USD"),
        new("DJ", "جيبوتي", "USD"),
        new("KM", "جزر القمر", "USD"),
        new(Other, "دولة ثانية", "USD"),
    };

    public static CountryInfo? Find(string? code) =>
        All.FirstOrDefault(c => c.Code == (code ?? "").Trim().ToUpperInvariant());

    public static bool PaysByCliq(string code) => code == Jordan;
}

// التحويل من دينار لعملة ثانية مع التقريب لفوق
public static class CurrencyMath
{
    public static decimal Convert(decimal jod, decimal rate, decimal step)
    {
        if (step <= 0) step = 1;
        return Math.Ceiling(jod * rate / step) * step;
    }
}