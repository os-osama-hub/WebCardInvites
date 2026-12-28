using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Models;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

[ApiController]
[ApiExplorerSettings(IgnoreApi = true)] // ما يظهر بالـ Swagger لأنه صفحة HTML
public class InvitationPageController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly InvitationRenderer _renderer;

    public InvitationPageController(AppDbContext db, InvitationRenderer renderer)
    {
        _db = db;
        _renderer = renderer;
    }

    private string BaseUrl => $"{Request.Scheme}://{Request.Host}";

    // GET /i/ahmad-sara ← الدعوة اللي بيفتحها الضيوف (بدون علامة مائية)
    [HttpGet("/i/{slug}")]
    public async Task<IActionResult> Show(string slug)
    {
        slug = slug.Trim().ToLowerInvariant();

        var inv = await _db.Invitations.AsNoTracking()
            .Include(i => i.Template)
            .Include(i => i.Features)
            .FirstOrDefaultAsync(i => i.InvitationSlug == slug);

        if (inv == null || inv.InvitationStatus != InvitationStatus.Active)
            return NotAvailable();

        Dictionary<string, string> values;
        try { values = JsonSerializer.Deserialize<Dictionary<string, string>>(inv.InvitationFieldValuesJson) ?? new(); }
        catch (JsonException) { values = new(); }

        var html = await _renderer.RenderAsync(new RenderRequest(
            inv.Template.TemplateFolderName,
            values,
            inv.InvitationEventDate,
            inv.Features.Select(f => f.FeatureKey).ToList(),
            inv.InvitationSlug,
            IsPreview: false,
            inv.InvitationRsvpWhatsAppNumber,
            BaseUrl,
            inv.Template.TemplatePreviewImageUrl,
            CustomFolder: inv.InvitationCustomFolder));   // الدعوة الجاهزة إذا انرفعت

        return html == null ? NotAvailable() : Html(html);
    }

    // GET /preview/4 ← معاينة التصميم ببيانات تجريبية وكل الميزات (للكتالوج) + علامة مائية
    [HttpGet("/preview/{templateId:int}")]
    public async Task<IActionResult> Preview(int templateId)
    {
        var template = await _db.Templates.AsNoTracking()
            .Include(t => t.Features)
            .FirstOrDefaultAsync(t => t.TemplateId == templateId);

        if (template == null) return NotAvailable();

        var html = await _renderer.RenderAsync(new RenderRequest(
            template.TemplateFolderName,
            new Dictionary<string, string>(InvitationRenderer.SampleValues),
            DateTime.Today.AddDays(30),
            template.Features.Select(f => f.FeatureKey).ToList(),
            "preview",
            IsPreview: true,
            "",
            BaseUrl,
            template.TemplatePreviewImageUrl));

        return html == null ? NotAvailable() : Html(PreviewWatermark.Inject(html));
    }

    private static ContentResult Html(string html) => new()
    {
        Content = html,
        ContentType = "text/html; charset=utf-8",
        StatusCode = 200
    };

    private static ContentResult NotAvailable() => new()
    {
        StatusCode = 404,
        ContentType = "text/html; charset=utf-8",
        Content = """
            <!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1"><title>الدعوة غير متاحة</title></head>
            <body style="font-family:sans-serif;text-align:center;padding:80px 20px;background:#f6f0e6;color:#594c39">
            <h2>الدعوة غير متاحة</h2><p>تأكد من الرابط، أو تواصل مع صاحب الدعوة.</p>
            </body></html>
            """
    };
}