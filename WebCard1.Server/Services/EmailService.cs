using System.Net;
using System.Net.Mail;
using System.Text;

namespace WebCard1.Server.Services;

public class EmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _log;

    public EmailService(IConfiguration config, ILogger<EmailService> log)
    {
        _config = config;
        _log = log;
    }

    // بيرجع false إذا الإيميل مش مضبوط أو فشل (وما بيوقف الموقع)
    public async Task<bool> SendAsync(string to, string subject, string html)
    {
        var host = _config["Smtp:Host"];
        var user = _config["Smtp:User"];
        var pass = _config["Smtp:Password"];

        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(user) || string.IsNullOrWhiteSpace(pass))
        {
            _log.LogInformation("SMTP مش مضبوط، تخطينا إيميل لـ {To}", to);
            return false;
        }

        try
        {
            using var msg = new MailMessage
            {
                From = new MailAddress(user, _config["Smtp:FromName"] ?? "web_card1"),
                Subject = subject,
                Body = html,
                IsBodyHtml = true,
                SubjectEncoding = Encoding.UTF8,
                BodyEncoding = Encoding.UTF8
            };
            msg.To.Add(to);

            var port = int.TryParse(_config["Smtp:Port"], out var p) ? p : 587;
            using var smtp = new SmtpClient(host, port)
            {
                EnableSsl = true,
                Credentials = new NetworkCredential(user, pass)
            };

            await smtp.SendMailAsync(msg);
            return true;
        }
        catch (Exception ex)
        {
            _log.LogWarning(ex, "فشل إرسال إيميل لـ {To}", to);
            return false;
        }
    }
}