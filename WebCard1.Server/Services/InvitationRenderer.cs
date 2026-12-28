using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace WebCard1.Server.Services;

// كل المعلومات اللي بتحتاجها الخدمة عشان تبني صفحة دعوة
public record RenderRequest(
    string TemplateFolder,
    Dictionary<string, string> Values,       // قيم الفراغات اللي عبّاها الزبون
    DateTime EventDate,
    IReadOnlyCollection<string> FeatureKeys, // الميزات اللي اختارها
    string Slug,
    bool IsPreview,
    string? RsvpWhatsApp,
    string BaseUrl,                          // http://localhost:5012 أو https://webcard1.com
    string? CoverUrl,
    bool SkipIntro = false,                  // المعاينة الحية: بدون شاشة الفيديو
    string? CustomFolder = null);            // دعوة جاهزة مرفوعة للطلب (بدل ملف التصميم)

public class InvitationRenderer
{
    private readonly string _templatesRoot;
    private readonly string _customRoot;

    private static readonly Regex FieldRegex = new(@"\{\{\s*(\w+)\s*\}\}", RegexOptions.Compiled);
    private static readonly Regex FeatureRegex = new(@"data-feature\s*=\s*[""']([\w-]+)[""']", RegexOptions.Compiled);
    private static readonly Regex HeadOpenRegex = new(@"<head[^>]*>", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    // الخانات اللي الزبون بيدخلها كوقت (17:00) والسيستم بيحولها لـ (٥:٠٠ مساءً)
    private static readonly HashSet<string> TimeFields = new()
    {
        "TimeFrom", "TimeTo", "GatherTime", "ZaffaTime",
        "Program1Time", "Program2Time", "Program3Time", "Program4Time", "Program5Time",
    };

    private static readonly string[] DayNames = { "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت" };
    private static readonly string[] MonthNames =
    {
        "كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران",
        "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"
    };

    // بيانات تجريبية للمعاينة
    public static readonly Dictionary<string, string> SampleValues = new()
    {
        ["EventType"] = "حفل زفاف",
        ["GradName"] = "لين",
        ["GradFamily"] = "أحمد",
        ["GradMajor"] = "هندسة معمارية",
        ["GradUniversity"] = "الجامعة الأردنية",
        ["Journey1Year"] = "٢٠٢٢",
        ["Journey1Title"] = "أول يوم بالجامعة",
        ["Journey1Text"] = "خطوة أولى وحلم كبير",
        ["Journey2Year"] = "٢٠٢٣",
        ["Journey2Title"] = "محاضرات وسهر",
        ["Journey2Text"] = "مشاريع ومذاكرة وقهوة كثير",
        ["Journey3Year"] = "٢٠٢٤",
        ["Journey3Title"] = "أحلى صحبة",
        ["Journey3Text"] = "ذكريات ما بتنتسى مع صاحباتي",
        ["Journey4Year"] = "٢٠٢٥",
        ["Journey4Title"] = "مشروع التخرّج",
        ["Journey4Text"] = "آخر تحدّي وأحلى إنجاز",
        ["Journey5Year"] = "٢٠٢٦",
        ["Journey5Title"] = "تخرّجت 🎓",
        ["Journey5Text"] = "الحمد لله، وصلنا",
        ["Program1Time"] = "19:00",
        ["Program1Title"] = "استقبال المعازيم",
        ["Program1Text"] = "بالقهوة السادة والورد",
        ["Program2Time"] = "19:30",
        ["Program2Title"] = "زفّة العروس",
        ["Program2Text"] = "بالثوب المطرّز والزغاريد",
        ["Program3Time"] = "20:00",
        ["Program3Title"] = "صينية الحنّة",
        ["Program3Text"] = "على ضوّ الشموع",
        ["Program4Time"] = "20:30",
        ["Program4Title"] = "الدبكة والأهازيج",
        ["Program4Text"] = "وحلقات الفرح",
        ["Program5Time"] = "21:30",
        ["Program5Title"] = "العشاء والحلويات",
        ["Program5Text"] = "حلاوة الليلة",
        ["GroomName"] = "أحمد",
        ["BrideName"] = "سارة",
        ["GroomFamily"] = "الخطيب",
        ["BrideFamily"] = "النجار",
        ["GroomParent"] = "نجل السيد\nخالد محمود\nالخطيب",
        ["BrideParent"] = "كريمة السيد\nعمر يوسف\nالنجار",
        ["TimeFrom"] = "18:00",
        ["TimeTo"] = "21:00",
        ["GatherTime"] = "16:30",
        ["GatherPlace"] = "أمام منزل العريس",
        ["GatherMapUrl"] = "https://maps.google.com",
        ["ZaffaTime"] = "17:00",
        ["ZaffaPlace"] = "من منزل والد العروس",
        ["HallName"] = "قاعة الياسمين",
        ["HallAddress"] = "عمّان – شارع المدينة المنورة",
        ["MapUrl"] = "https://maps.google.com",
        ["Verse"] = "وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا"
    };

    public InvitationRenderer(IWebHostEnvironment env)
    {
        _templatesRoot = Path.Combine(env.ContentRootPath, "Storage", "Templates");
        _customRoot = Path.Combine(env.ContentRootPath, "Storage", "Custom");
    }

    private static readonly HashSet<string> ManagedByAddOns = new() { "rsvp", "rsvp_link", "wishes" };

    // الطلب إله دعوة جاهزة؟ ← منقرأها هي بدل التصميم
    private bool IsCustom(RenderRequest req) =>
        !string.IsNullOrEmpty(req.CustomFolder) && req.CustomFolder.All(char.IsLetterOrDigit);

    public async Task<string?> RenderAsync(RenderRequest req)
    {
        var custom = IsCustom(req);
        var indexPath = custom
            ? Path.Combine(_customRoot, req.CustomFolder!, "index.html")
            : Path.Combine(_templatesRoot, req.TemplateFolder, "index.html");
        if (!File.Exists(indexPath)) return null;

        var html = await File.ReadAllTextAsync(indexPath);
        var chosen = new HashSet<string>(req.FeatureKeys);

        // تأكيد الحضور صار دايماً بينحفظ على الموقع (انلغى الواتساب)،
        // فالقالب لازم يشتغل بوضع rsvp_link تلقائياً
        if (chosen.Contains("rsvp")) chosen.Add("rsvp_link");

        // 1) حذف الأقسام اللي الزبون ما اختارها
        var templateFeatures = FeatureRegex.Matches(html).Select(m => m.Groups[1].Value).Distinct().ToList();
        // الدعوة الجاهزة: كل اللي فيها مقصود، فبنشيل بس أقسام تأكيد الحضور والتهاني إذا مش مطلوبة
        foreach (var key in templateFeatures.Where(k => !chosen.Contains(k)))
            if (!custom || ManagedByAddOns.Contains(key))
                html = RemoveFeature(html, key);

        // 2) تعبئة الفراغات (مع HtmlEncode عشان ما حدا يحط كود بالأسماء)
        var values = BuildValues(req);
        html = FieldRegex.Replace(html, m =>
            WebUtility.HtmlEncode(values.TryGetValue(m.Groups[1].Value, out var v) ? v : ""));

        // 3) <base> عشان ملفات التصميم (assets/...) تشتغل + إعدادات الدعوة للـ JavaScript
        var wc = new
        {
            slug = req.Slug,
            preview = req.IsPreview,
            features = chosen.ToArray(),
            eventIso = BuildEventIso(req),
            rsvpWhatsApp = ""  // انلغى: كل التأكيدات بتنحفظ على الموقع
        };
        var json = JsonSerializer.Serialize(wc); // بيعمل escape لـ < و > فآمن جوا <script>

        var baseHref = custom ? $"/c/{req.CustomFolder}/" : $"/t/{req.TemplateFolder}/";
        html = HeadOpenRegex.Replace(html, m => m.Value + $"\n<base href=\"{baseHref}\">", 1);

        var headExtra = $"<script>window.WC={json};</script>\n";
        if (req.SkipIntro)
            headExtra += "<style>.intro{display:none!important}</style>\n";

        var headClose = html.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
        if (headClose >= 0)
            html = html.Insert(headClose, headExtra);

        if (req.SkipIntro)
        {
            var bodyClose = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
            if (bodyClose >= 0)
                html = html.Insert(bodyClose,
                    "<script>document.body.classList.remove('lock');document.body.classList.add('opened');</script>\n");
        }

        return html;
    }

    // ===== تجهيز القيم =====
    private Dictionary<string, string> BuildValues(RenderRequest req)
    {
        var v = new Dictionary<string, string>(req.Values);

        // نوع المناسبة: الطلبات القديمة (قبل الخانة) بتضل "حفل زفاف"
        if (string.IsNullOrWhiteSpace(v.GetValueOrDefault("EventType"))) v["EventType"] = "حفل زفاف";

        // الأوقات
        foreach (var f in TimeFields)
            if (v.TryGetValue(f, out var t) && TryParseTime(t, out var ts))
                v[f] = FormatTime(ts);

        // أول حرف من كل اسم (للشعار)
        v["GroomInitial"] = FirstLetter(v.GetValueOrDefault("GroomName"));
        v["GradInitial"] = FirstLetter(v.GetValueOrDefault("GradName"));
        v["BrideInitial"] = FirstLetter(v.GetValueOrDefault("BrideName"));

        // التاريخ بكل أشكاله من تاريخ واحد
        var d = req.EventDate;
        v["EventDayName"] = DayNames[(int)d.DayOfWeek];
        v["EventDay"] = ToArabicDigits(d.Day.ToString());
        v["EventMonthName"] = MonthNames[d.Month - 1];
        v["EventYear"] = ToArabicDigits(d.Year.ToString());
        v["ClassYear"] = d.Year.ToString();                       // "Class of 2026" بالأرقام الإنجليزية
        v["EventMonthYear"] = ToArabicDigits($"{d.Month} / {d.Year}");

        // الصور والصوت: بس مسارات من موقعنا، وإلا الافتراضي
        v["HallPhoto"] = SafeLocalPath(v.GetValueOrDefault("HallPhoto"), "assets/hall-default.jpg");
        v["AudioUrl"] = SafeLocalPath(v.GetValueOrDefault("AudioUrl"), "assets/song.mp3");

        // رابط الخريطة: لازم يبدأ بـ https (حماية من روابط javascript:)
        var map = v.GetValueOrDefault("MapUrl") ?? "";
        v["MapUrl"] = map.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ? map : "#";

        // رابط موقع التجمّع (اختياري): نفس الحماية، وإذا مش صالح بيضل فاضي والزر بيختفي
        var gatherMap = v.GetValueOrDefault("GatherMapUrl") ?? "";
        v["GatherMapUrl"] = gatherMap.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ? gatherMap : "";

        // روابط معاينة الواتساب
        v["PageUrl"] = req.IsPreview ? req.BaseUrl : $"{req.BaseUrl}/i/{req.Slug}";
        var og = Path.Combine(_templatesRoot, req.TemplateFolder, "assets", "og.jpg");
        var custom = v.GetValueOrDefault(OrderRules.OgCustomKey);
        var customOg = IsCustom(req) ? FindCustomOg(req.CustomFolder!) : null;
        v["OgImage"] = customOg != null
            ? $"{req.BaseUrl}/c/{req.CustomFolder}/{customOg}"      // صورة og.jpg جوا الدعوة الجاهزة (بالأسماء)
            : !req.IsPreview && !string.IsNullOrEmpty(custom)
            ? req.BaseUrl + custom                                   // معاينة خاصة بالأسماء والتاريخ
            : File.Exists(og)
                ? $"{req.BaseUrl}/t/{req.TemplateFolder}/assets/og.jpg"
                : (req.CoverUrl != null ? req.BaseUrl + req.CoverUrl : "");

        return v;
    }

    // صورة معاينة الرابط بالدعوة الجاهزة: og.jpg بأول المجلد أو بـ assets/
    private string? FindCustomOg(string folder)
    {
        foreach (var rel in new[] { "og.jpg", "assets/og.jpg" })
            if (File.Exists(Path.Combine(_customRoot, folder, rel))) return rel;
        return null;
    }

    private static string BuildEventIso(RenderRequest req)
    {
        var time = TimeSpan.FromHours(19);
        if (req.Values.TryGetValue("TimeFrom", out var tf) && TryParseTime(tf, out var parsed))
            time = parsed;
        // الأردن +03:00
        return req.EventDate.Date.Add(time).ToString("yyyy-MM-dd'T'HH:mm:ss", CultureInfo.InvariantCulture) + "+03:00";
    }

    // ===== حذف قسم كامل حسب data-feature =====
    private static string RemoveFeature(string html, string key)
    {
        var openRegex = new Regex($@"<(\w+)\b[^>]*\bdata-feature\s*=\s*[""']{Regex.Escape(key)}[""'][^>]*>");
        while (true)
        {
            var open = openRegex.Match(html);
            if (!open.Success) return html;

            var tag = open.Groups[1].Value;
            var tagRegex = new Regex($@"<(/?){tag}\b[^>]*>", RegexOptions.IgnoreCase);
            int depth = 0, end = -1;
            foreach (Match t in tagRegex.Matches(html, open.Index))
            {
                depth += t.Groups[1].Value == "/" ? -1 : 1;
                if (depth == 0) { end = t.Index + t.Length; break; }
            }
            if (end < 0) return html; // HTML مش مسكّر صح، منتركه
            html = html.Remove(open.Index, end - open.Index);
        }
    }

    // ===== دوال صغيرة =====
    private static bool TryParseTime(string s, out TimeSpan t) =>
        TimeSpan.TryParseExact(s.Trim(), new[] { @"hh\:mm", @"h\:mm" }, CultureInfo.InvariantCulture, out t);

    private static string FormatTime(TimeSpan t)
    {
        var h = t.Hours % 12;
        if (h == 0) h = 12;
        var period = t.Hours < 12 ? "صباحاً" : "مساءً";
        return ToArabicDigits($"{h}:{t.Minutes:00}") + " " + period;
    }

    private static string ToArabicDigits(string s) =>
        string.Concat(s.Select(c => c >= '0' && c <= '9' ? (char)('٠' + (c - '0')) : c));

    private static string FirstLetter(string? name)
    {
        var s = name?.Trim();
        return string.IsNullOrEmpty(s) ? "" : s.Substring(0, 1);
    }

    private static string SafeLocalPath(string? path, string fallback)
    {
        if (string.IsNullOrWhiteSpace(path)) return fallback;
        var p = path.Trim();
        if ((p.StartsWith("/") && !p.StartsWith("//")) || p.StartsWith("assets/")) return p;
        return fallback;
    }
}