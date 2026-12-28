using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Models;
using WebPush;

namespace WebCard1.Server.Services;

public class NotificationService
{
    private readonly AppDbContext _db;
    private readonly EmailService _email;
    private readonly VapidKeyStore _keys;
    private readonly IConfiguration _config;
    private readonly ILogger<NotificationService> _log;

    public NotificationService(AppDbContext db, EmailService email, VapidKeyStore keys,
        IConfiguration config, ILogger<NotificationService> log)
    {
        _db = db;
        _email = email;
        _keys = keys;
        _config = config;
        _log = log;
    }

    // 💳 زبون رفع وصل ← إشعار على تلفونك + إيميل إلك
    public async Task NotifyNewPaymentAsync(Invitation inv, string requestBaseUrl)
    {
        var url = $"{BaseUrl(requestBaseUrl)}/admin/orders/{inv.InvitationId}";
        var title = "💳 طلب جديد بانتظار التأكيد";
        var method = inv.InvitationPaymentMethod == PaymentMethod.Transfer ? "حوالة" : "CliQ";
        var body = $"{inv.InvitationCustomerName} · {OrderMoney.Amount(inv):0.##} {inv.InvitationCurrencyCode} · {method} · {inv.InvitationOrderNumber}";

        await SendPushToAdminsAsync(title, body, url);

        var adminEmail = await SettingAsync("AdminEmail");
        if (!string.IsNullOrWhiteSpace(adminEmail))
        {
            await _email.SendAsync(adminEmail, title, Layout(title,
                $"<p>{Enc(body)}</p><p><a class=\"btn\" href=\"{url}\">افتح الطلب</a></p>"));
        }
    }

    // 📝 زبون عبّى فورم الطلب ← إشعار على تلفونك + إيميل إلك
    public async Task NotifyNewFormRequestAsync(FormRequest r, string requestBaseUrl)
    {
        var url = $"{BaseUrl(requestBaseUrl)}/admin/requests";
        var title = "📝 فورم طلب جديد";
        var body = $"{r.FormRequestCustomerName} · {r.FormRequestTemplateName} · {r.FormRequestEventDate:yyyy-MM-dd}";

        await SendPushToAdminsAsync(title, body, url);

        var adminEmail = await SettingAsync("AdminEmail");
        if (!string.IsNullOrWhiteSpace(adminEmail))
        {
            await _email.SendAsync(adminEmail, title, Layout(title,
                $"<p>{Enc(body)}</p><p><a class=\"btn\" href=\"{url}\">افتح الطلبات</a></p>"));
        }
    }

    // ✅ أكّدت الطلب ← إيميل للزبون فيه الروابط
    public async Task NotifyApprovedAsync(Invitation inv, string requestBaseUrl)
    {
        if (string.IsNullOrWhiteSpace(inv.InvitationCustomerEmail)) return;

        var b = BaseUrl(requestBaseUrl);
        var invite = $"{b}/i/{inv.InvitationSlug}";
        var manage = $"{b}/order/{inv.InvitationManageToken}";

        var html = Layout("دعوتك جاهزة 🎉", $"""
            <p>مرحبا {Enc(inv.InvitationCustomerName)} 🤍</p>
            <p>دعوتك جاهزة، وبتقدر تشاركها مع الأهل والأصحاب هلأ:</p>
            <p><a class="btn" href="{invite}">افتح الدعوة</a></p>
            <p dir="ltr" style="font-size:13px;color:#8f8370">{invite}</p>
            <p>صفحة طلبك (فيها قائمة الحضور والتهاني إذا اخترتهم):<br><a href="{manage}">{manage}</a></p>
            <p>ألف مبروك، وشكراً لاختياركم WebCard Invites ✨</p>
            """);

        await _email.SendAsync(inv.InvitationCustomerEmail, "دعوتك جاهزة 🎉 | WebCard Invites", html);
    }

    // بيبعت إشعار لكل الأجهزة المسجّلة، وبيرجع كم جهاز وصله
    public async Task<int> SendPushToAdminsAsync(string title, string body, string url)
    {
        var subs = await _db.AdminPushSubscriptions.ToListAsync();
        if (subs.Count == 0) return 0;

        var (publicKey, privateKey) = _keys.Get();
        var adminEmail = await SettingAsync("AdminEmail");
        var subject = "mailto:" + (string.IsNullOrWhiteSpace(adminEmail) ? "admin@webcard1.com" : adminEmail);
        var vapid = new VapidDetails(subject, publicKey, privateKey);
        var payload = JsonSerializer.Serialize(new { title, body, url });

        var client = new WebPushClient();
        var sent = 0;

        foreach (var s in subs)
        {
            try
            {
                var sub = new PushSubscription(s.AdminPushSubscriptionEndpoint, s.AdminPushSubscriptionP256dh, s.AdminPushSubscriptionAuth);
                await client.SendNotificationAsync(sub, payload, vapid);
                sent++;
            }
            catch (WebPushException ex) when (ex.StatusCode is HttpStatusCode.Gone or HttpStatusCode.NotFound)
            {
                _db.AdminPushSubscriptions.Remove(s); // الجهاز لغى الإشعارات
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "فشل إرسال إشعار");
            }
        }

        await _db.SaveChangesAsync();
        return sent;
    }

    // ===== مساعدة =====
    private string BaseUrl(string requestBaseUrl)
    {
        var configured = _config["App:PublicBaseUrl"];
        return string.IsNullOrWhiteSpace(configured) ? requestBaseUrl : configured.TrimEnd('/');
    }

    private async Task<string?> SettingAsync(string key) =>
        await _db.SiteSettings.AsNoTracking()
            .Where(s => s.SiteSettingKey == key)
            .Select(s => s.SiteSettingValue)
            .FirstOrDefaultAsync();

    private static string Enc(string s) => WebUtility.HtmlEncode(s);

    private static string Layout(string title, string content) => $$"""
        <!doctype html>
        <html lang="ar" dir="rtl"><head><meta charset="utf-8">
        <style>
          body{margin:0;background:#f6f0e6;font-family:Tahoma,Arial,sans-serif;color:#4a3f30}
          .card{max-width:520px;margin:30px auto;background:#fffdf9;border:1px solid #e6dccb;border-radius:18px;padding:28px;line-height:1.9}
          h1{color:#8a6a3b;font-size:24px;margin:0 0 12px}
          a{color:#8a6a3b}
          .btn{display:inline-block;background:#8a6a3b;color:#fff !important;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:bold}
          .foot{text-align:center;color:#8f8370;font-size:12px;margin-top:18px}
        </style></head>
        <body><div class="card"><h1>{{Enc(title)}}</h1>{{content}}
        <div class="foot">WebCard Invites · دعوات إلكترونية</div></div></body></html>
        """;
}