using System.Text.RegularExpressions;

namespace WebCard1.Server.Services;

public static class OrderRules
{
    private static readonly Regex SlugRegex = new(@"^[a-z0-9]+(?:-[a-z0-9]+)*$", RegexOptions.Compiled);

    // خانات لازم الزبون يعبيها (إذا موجودة بالقالب)
    public static readonly string[] RequiredFields = { "EventType", "GroomName", "BrideName", "GradName", "HallName", "TimeFrom" };

    // خانات السيستم بيحسبها لحاله، الزبون ما بيقدر يغيرها
    // مفتاح صورة معاينة الواتساب الخاصة بالدعوة (بالأسماء والتاريخ)
    public const string OgCustomKey = "OgCustomImage";

    public static readonly HashSet<string> SystemFields = new()
    {
        "GroomInitial", "BrideInitial", "EventDayName", "EventDay", "EventMonthName",
        "EventYear", "EventMonthYear", "PageUrl", "OgImage",
        "GradInitial", "ClassYear"
    };

    // بالمعاينة: إذا الزبون لسا ما كتب، منعرض بيانات تجريبية بدل الفراغ
    public static readonly string[] PreviewDefaults =
    {
        "GroomName", "BrideName", "GroomFamily", "BrideFamily", "HallName", "HallAddress", "TimeFrom", "TimeTo", "Verse",
        "GradName", "GradFamily", "GradMajor", "GradUniversity"   // (محطات الرحلة لا: إذا الزبونة مسحتها لازم تختفي)
    };

    public const int MaxValueLength = 500;

    // خانات فورم الطلب العام (بتنحفظ مع الطلب وبتطلع بالأدمن)
    public const string RequestOwnersKey = "OwnerNames";
    public static readonly string[] RequestKeys = { "EventType", RequestOwnersKey, "TimeFrom", "HallName", "MapUrl" };

    public static bool IsValidSlug(string s) =>
        s.Length >= 3 && s.Length <= 60 && SlugRegex.IsMatch(s);

    // بس الخانات الموجودة بالقالب، بدون الفاضية، وبحد أقصى للطول
    public static Dictionary<string, string> CleanValues(Dictionary<string, string>? input, IEnumerable<string> templateFields)
    {
        var allowed = new HashSet<string>(templateFields);
        var result = new Dictionary<string, string>();
        if (input == null) return result;

        foreach (var (key, value) in input)
        {
            // صورة معاينة الواتساب اللي رسمها المتصفح: بس صورة jpg من رفعاتنا
            if (key == OgCustomKey)
            {
                if (value != null && value.StartsWith("/uploads/") && value.EndsWith(".jpg") && !value.Contains(".."))
                    result[key] = value;
                continue;
            }

            if (!allowed.Contains(key) || SystemFields.Contains(key) || string.IsNullOrWhiteSpace(value)) continue;
            var v = value.Trim().Replace("\r\n", "\n");
            if (v.Length > MaxValueLength) v = v[..MaxValueLength];
            result[key] = v;
        }
        return result;
    }

    // 0791234567 أو ٠٧٩١٢٣٤٥٦٧ ← 962791234567
    public static string? CleanPhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return null;

        var digits = new string(phone
            .Select(c => c >= '٠' && c <= '٩' ? (char)('0' + (c - '٠')) : c)
            .Where(c => c >= '0' && c <= '9')
            .ToArray());

        if (digits.StartsWith("00")) digits = digits[2..];
        if (digits.StartsWith("07") && digits.Length == 10) digits = "962" + digits[1..];

        return digits.Length is >= 8 and <= 15 ? digits : null;
    }
}