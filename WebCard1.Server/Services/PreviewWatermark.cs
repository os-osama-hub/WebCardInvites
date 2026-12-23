using System.Text;

namespace WebCard1.Server.Services;

// بتضيف العلامة المائية لصفحات المعاينة بس (مش للدعوات المدفوعة)
// مرسومة كنص حقيقي (مش صورة خلفية) عشان ما في ستايل بالتصميم يقدر يخفيها
public static class PreviewWatermark
{
    private const string BrandText = "WebCard Invites";
    private const int Rows = 14;
    private const int PerRow = 6;

    // منبنيها مرة وحدة بس
    private static readonly string Snippet = Build();

    public static string Inject(string html)
    {
        if (string.IsNullOrEmpty(html)) return html;

        var i = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
        return i >= 0 ? html.Insert(i, Snippet) : html + Snippet;
    }

    private static string Build()
    {
        // صفوف من النص، والصفوف الفردية مزاحة عشان يطلع شكل متداخل
        var rows = new StringBuilder();
        for (var r = 0; r < Rows; r++)
        {
            rows.Append(r % 2 == 0 ? "<div class=\"wc-wm-row\">" : "<div class=\"wc-wm-row odd\">");
            for (var c = 0; c < PerRow; c++)
                rows.Append("<span>").Append(BrandText).Append("</span>");
            rows.Append("</div>");
        }

        return $$"""

            <style>
              html body #wc-wm{position:fixed!important;inset:0!important;z-index:2147483646!important;
                pointer-events:none!important;overflow:hidden!important;display:block!important;
                visibility:visible!important;opacity:1!important;background:none!important;
                margin:0!important;padding:0!important;transform:none!important;filter:none!important;}
              html body #wc-wm .wc-wm-in{position:absolute!important;top:-60%!important;left:-60%!important;
                width:220%!important;height:220%!important;transform:rotate(-28deg)!important;
                display:block!important;margin:0!important;padding:0!important;}
              html body #wc-wm .wc-wm-row{display:block!important;white-space:nowrap!important;
                margin:0 0 160px 0!important;padding:0!important;direction:ltr!important;text-align:left!important;}
              html body #wc-wm .wc-wm-row.odd{padding-left:230px!important;}
              html body #wc-wm span{display:inline-block!important;margin:0 200px 0 0!important;padding:0!important;
                font:700 24px/1 Georgia,'Times New Roman',serif!important;letter-spacing:.5px!important;
                color:rgba(110,85,50,.16)!important;text-shadow:0 1px 0 rgba(255,255,255,.25)!important;
                background:none!important;border:0!important;opacity:1!important;visibility:visible!important;
                -webkit-user-select:none!important;user-select:none!important;}
              html body #wc-wm-bar{position:fixed!important;top:10px!important;left:50%!important;
                transform:translateX(-50%)!important;z-index:2147483647!important;pointer-events:none!important;
                white-space:nowrap!important;direction:rtl!important;display:block!important;
                font:600 12px/1 'Readex Pro',system-ui,sans-serif!important;color:#fff!important;
                background:rgba(74,63,48,.82)!important;padding:8px 14px!important;border-radius:999px!important;
                box-shadow:0 6px 18px -8px rgba(0,0,0,.5)!important;}
            </style>
            <div id="wc-wm" aria-hidden="true"><div class="wc-wm-in">{{rows}}</div></div>
            <div id="wc-wm-bar">نسخة معاينة · العلامة بتختفي بعد تأكيد الدفع</div>
            <script>
              // إذا حدا شالها من أدوات المطور، بترجع لحالها
              (function () {
                var wm = document.getElementById('wc-wm');
                var bar = document.getElementById('wc-wm-bar');
                new MutationObserver(function () {
                  if (!document.body.contains(wm)) document.body.appendChild(wm);
                  if (!document.body.contains(bar)) document.body.appendChild(bar);
                }).observe(document.body, { childList: true });
              })();
            </script>

            """;
    }
}