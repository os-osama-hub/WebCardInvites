using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers.Admin;

// دعوات الزباين: بترفع ملف الدعوة الجاهز (zip) وبتطلع على /i/{slug}
// مع تأكيد الحضور والتهاني إذا اخترتهم، وصفحة للزبون /order/{token}
[Authorize]
[ApiController]
[Route("api/admin/invitations")]
public class AdminInvitationsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly InvitationRenderer _renderer;
    private readonly string _customRoot;
    private readonly string _uploadsRoot;
    private readonly string _proofsRoot;
    private const long MaxZipSize = 20 * 1024 * 1024;   // 20MB (زي التصاميم)

    public AdminInvitationsController(AppDbContext db, InvitationRenderer renderer, IWebHostEnvironment env)
    {
        _db = db;
        _renderer = renderer;
        _customRoot = Path.Combine(env.ContentRootPath, "Storage", "Custom");
        _uploadsRoot = Path.Combine(env.ContentRootPath, "Storage", "Uploads");
        _proofsRoot = Path.Combine(env.ContentRootPath, "Storage", "Proofs");
    }

    // GET api/admin/invitations ← كل الدعوات (الأحدث أول)
    [HttpGet]
    public async Task<List<AdminInvitationListDto>> GetAll()
    {
        var list = await _db.Invitations.AsNoTracking()
            .Include(i => i.Template)
            .Include(i => i.Features)
            .OrderByDescending(i => i.InvitationCreatedAt)
            .Take(300)
            .ToListAsync();

        return list.Select(i => Fill(new AdminInvitationListDto(), i)).ToList();
    }

    // GET api/admin/invitations/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminInvitationDetailsDto>> Get(int id)
    {
        var inv = await Load(id);
        return inv == null ? NotFound() : await ToDetails(inv);
    }

    // POST api/admin/invitations ← دعوة جديدة (البيانات + ملف zip)، بتكون شغّالة على طول
    [HttpPost]
    [RequestSizeLimit(MaxZipSize + 1024 * 1024)]
    public async Task<ActionResult<AdminInvitationDetailsDto>> Create([FromForm] AdminInvitationCreateDto dto)
    {
        var (error, data) = await Validate(dto, currentId: null);
        if (error != null) return BadRequest(error);

        var zipError = CheckZip(dto.InvitationZip);
        if (zipError != null) return BadRequest(zipError);

        var (folder, extractError) = Extract(dto.InvitationZip);
        if (extractError != null) return BadRequest(extractError);

        var inv = new Invitation
        {
            InvitationOrderNumber = await NewOrderNumber(),
            InvitationStatus = InvitationStatus.Active,
            InvitationActivatedAt = DateTime.UtcNow,
            InvitationCustomFolder = folder,
            InvitationCustomUploadedAt = DateTime.UtcNow,
            InvitationFieldValuesJson = "{}",
            InvitationPaymentMethod = PaymentMethod.Cliq,
            InvitationCountryCode = CountryCatalog.Jordan,
            InvitationCurrencyCode = "JOD",
            InvitationRateUsed = 1
        };
        Apply(inv, data!);

        _db.Invitations.Add(inv);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            DeleteFolder(folder);
            return Conflict("ما انحفظت الدعوة، يمكن الرابط انأخذ. جرّب رابط ثاني.");
        }

        return await ToDetails(inv);
    }

    // PUT api/admin/invitations/5 ← تعديل البيانات (الاسم، الرابط، التاريخ، الإضافات)
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminInvitationDetailsDto>> Update(int id, AdminInvitationUpdateDto dto)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();

        var (error, data) = await Validate(dto, currentId: id);
        if (error != null) return BadRequest(error);

        Apply(inv, data!);
        inv.InvitationUpdatedAt = DateTime.UtcNow;

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("ما انحفظ التعديل، يمكن الرابط انأخذ. جرّب رابط ثاني.");
        }

        return await ToDetails(inv);
    }

    // POST api/admin/invitations/5/file ← استبدال ملف الدعوة (الرابط بيضل نفسه)
    [HttpPost("{id:int}/file")]
    [RequestSizeLimit(MaxZipSize + 1024 * 1024)]
    public async Task<ActionResult<AdminInvitationDetailsDto>> ReplaceFile(int id, [FromForm] AdminInvitationFileDto dto)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();

        var zipError = CheckZip(dto.InvitationZip);
        if (zipError != null) return BadRequest(zipError);

        var (folder, extractError) = Extract(dto.InvitationZip);
        if (extractError != null) return BadRequest(extractError);

        var old = inv.InvitationCustomFolder;
        inv.InvitationCustomFolder = folder;
        inv.InvitationCustomUploadedAt = DateTime.UtcNow;
        inv.InvitationUpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        DeleteFolder(old);   // بعد الحفظ، عشان الدعوة ما تنقطع ولا لحظة
        return await ToDetails(inv);
    }

    // GET api/admin/invitations/5/preview ← شوف الدعوة زي ما بتطلع
    [HttpGet("{id:int}/preview")]
    public async Task<IActionResult> Preview(int id)
    {
        var inv = await Load(id);
        if (inv == null) return NotFound();

        var html = await _renderer.RenderAsync(new RenderRequest(
            inv.Template.TemplateFolderName,
            ReadValues(inv),
            inv.InvitationEventDate,
            inv.Features.Select(f => f.FeatureKey).ToList(),
            inv.InvitationSlug,
            IsPreview: true,
            inv.InvitationRsvpWhatsAppNumber,
            $"{Request.Scheme}://{Request.Host}",
            inv.Template.TemplatePreviewImageUrl,
            CustomFolder: inv.InvitationCustomFolder));

        return html == null ? NotFound() : Content(html, "text/html; charset=utf-8");
    }

    // POST api/admin/invitations/5/suspend ← إيقاف (الرابط بيوقف، والبيانات بتضل)
    [HttpPost("{id:int}/suspend")]
    public async Task<ActionResult<AdminInvitationDetailsDto>> Suspend(int id)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();
        if (inv.InvitationStatus != InvitationStatus.Active) return BadRequest("بس الدعوة الشغّالة بتنوقف.");

        inv.InvitationStatus = InvitationStatus.Suspended;
        await _db.SaveChangesAsync();
        return await ToDetails(inv);
    }

    // POST api/admin/invitations/5/activate ← تشغيل دعوة موقوفة (أو طلب قديم)
    [HttpPost("{id:int}/activate")]
    public async Task<ActionResult<AdminInvitationDetailsDto>> Activate(int id)
    {
        var inv = await Load(id, tracking: true);
        if (inv == null) return NotFound();
        if (inv.InvitationStatus == InvitationStatus.Active) return BadRequest("الدعوة شغّالة أصلاً.");

        inv.InvitationStatus = InvitationStatus.Active;
        inv.InvitationActivatedAt ??= DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return await ToDetails(inv);
    }

    // DELETE api/admin/invitations/5?confirm=WC-11742 ← حذف نهائي مع الحضور والتهاني والملفات
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, [FromQuery] string? confirm)
    {
        var inv = await _db.Invitations.FirstOrDefaultAsync(i => i.InvitationId == id);
        if (inv == null) return NotFound();

        if (!string.Equals(confirm?.Trim(), inv.InvitationOrderNumber, StringComparison.OrdinalIgnoreCase))
            return BadRequest("رقم الدعوة مش مطابق.");

        // ملفات الطلبات القديمة (صور، صوت، وصل) + ملف الدعوة الجاهز
        var files = new List<string>();
        foreach (var v in ReadValues(inv).Values)
            if (v != null && v.StartsWith("/uploads/") && !v.Contains(".."))
                files.Add(Path.Combine(_uploadsRoot, Path.GetFileName(v)));
        if (!string.IsNullOrEmpty(inv.InvitationPaymentProofUrl))
            files.Add(Path.Combine(_proofsRoot, Path.GetFileName(inv.InvitationPaymentProofUrl)));
        var folder = inv.InvitationCustomFolder;

        _db.Invitations.Remove(inv);   // الحضور والتهاني بينحذفوا معها (Cascade)
        await _db.SaveChangesAsync();

        foreach (var f in files)
        {
            try { if (System.IO.File.Exists(f)) System.IO.File.Delete(f); } catch { }
        }
        DeleteFolder(folder);
        return NoContent();
    }

    // ===== مساعدة =====
    private record InvitationData(Template Template, string CustomerName, string CustomerPhone, string Slug,
        DateTime EventDate, List<Feature> AddOns, decimal Total);

    private async Task<(string? Error, InvitationData? Data)> Validate(AdminInvitationUpdateDto dto, int? currentId)
    {
        var template = await _db.Templates.FirstOrDefaultAsync(t => t.TemplateId == dto.InvitationTemplateId);
        if (template == null) return ("اختار التصميم.", null);

        var name = dto.InvitationCustomerName.Trim();
        if (name.Length < 2) return ("اكتب اسم الزبون.", null);

        var phone = OrderRules.CleanPhone(dto.InvitationCustomerPhone);
        if (phone == null) return ("رقم واتساب الزبون مش صحيح.", null);

        var slug = dto.InvitationSlug.Trim().ToLowerInvariant();
        if (!OrderRules.IsValidSlug(slug))
            return ("الرابط لازم يكون حروف إنجليزية صغيرة وأرقام وشرطة (-) بس.", null);
        if (await _db.Invitations.AnyAsync(i => i.InvitationSlug == slug && i.InvitationId != (currentId ?? 0)))
            return ("الرابط مأخوذ، اختار غيره.", null);

        var keys = new List<string>();
        if (dto.InvitationRsvp) keys.Add(InvitationAddOns.Rsvp);
        if (dto.InvitationWishes) keys.Add(InvitationAddOns.Wishes);
        var addOns = await _db.Features.Where(f => keys.Contains(f.FeatureKey)).ToListAsync();

        var total = template.TemplateBasePrice + addOns.Sum(f => f.FeaturePrice);
        return (null, new InvitationData(template, name, phone, slug,
            dto.InvitationEventDate!.Value.Date, addOns, total));
    }

    private static void Apply(Invitation inv, InvitationData d)
    {
        inv.TemplateId = d.Template.TemplateId;
        inv.Template = d.Template;
        inv.InvitationCustomerName = d.CustomerName;
        inv.InvitationCustomerPhone = d.CustomerPhone;
        inv.InvitationSlug = d.Slug;
        inv.InvitationEventDate = d.EventDate;
        inv.InvitationTotalPrice = d.Total;
        inv.InvitationAmountInCurrency = d.Total;
        inv.PackageId = null;

        // الإضافتين بس بيتغيروا، وأي ميزة قديمة ثانية (ملاحظات الطلبات القديمة) بتضل
        inv.Features.RemoveAll(f => InvitationAddOns.Keys.Contains(f.FeatureKey));
        inv.Features.AddRange(d.AddOns);
    }

    private static string? CheckZip(IFormFile zip)
    {
        if (Path.GetExtension(zip.FileName).ToLowerInvariant() != ".zip")
            return "ملف الدعوة لازم يكون zip.";
        if (zip.Length == 0 || zip.Length > MaxZipSize)
            return "حجم ملف الدعوة لازم يكون أقل من 20MB.";
        return null;
    }

    // فك الـ zip بمجلد جديد (بنفس فحوصات التصاميم)
    private (string? Folder, string? Error) Extract(IFormFile zip)
    {
        var folder = Guid.NewGuid().ToString("N");
        var destDir = Path.Combine(_customRoot, folder);
        try
        {
            AdminTemplatesController.ExtractZipSafely(zip, destDir);
            if (!System.IO.File.Exists(Path.Combine(destDir, "index.html")))
                throw new InvalidDataException("ما لقيت index.html بأول الـ zip. حدد الملفات نفسها وسوّيلهم zip، مش المجلد.");
            return (folder, null);
        }
        catch (Exception ex) when (ex is InvalidDataException or IOException)
        {
            DeleteFolder(folder);
            return (null, ex is InvalidDataException ? ex.Message : "الملف مش zip صالح.");
        }
    }

    // بس أسماء مجلدات عادية (guid)، عشان ما ينحذف اشي برا Storage/Custom
    private void DeleteFolder(string? folder)
    {
        if (string.IsNullOrEmpty(folder) || !folder.All(char.IsLetterOrDigit)) return;
        try
        {
            var dir = Path.Combine(_customRoot, folder);
            if (Directory.Exists(dir)) Directory.Delete(dir, true);
        }
        catch { }
    }

    private Task<Invitation?> Load(int id, bool tracking = false)
    {
        var q = _db.Invitations
            .Include(i => i.Template)
            .Include(i => i.Features)
            .AsQueryable();
        if (!tracking) q = q.AsNoTracking();
        return q.FirstOrDefaultAsync(i => i.InvitationId == id);
    }

    // WC-48213
    private async Task<string> NewOrderNumber()
    {
        for (var i = 0; i < 20; i++)
        {
            var number = $"WC-{Random.Shared.Next(10000, 100000)}";
            if (!await _db.Invitations.AnyAsync(x => x.InvitationOrderNumber == number))
                return number;
        }
        return $"WC-{Guid.NewGuid().ToString("N")[..8].ToUpper()}";
    }

    private static Dictionary<string, string> ReadValues(Invitation inv)
    {
        try { return JsonSerializer.Deserialize<Dictionary<string, string>>(inv.InvitationFieldValuesJson) ?? new(); }
        catch (JsonException) { return new(); }
    }

    private static DateTime Utc(DateTime d) => DateTime.SpecifyKind(d, DateTimeKind.Utc);
    private static DateTime? Utc(DateTime? d) => d == null ? null : DateTime.SpecifyKind(d.Value, DateTimeKind.Utc);

    private static T Fill<T>(T dto, Invitation i) where T : AdminInvitationListDto
    {
        dto.InvitationId = i.InvitationId;
        dto.InvitationOrderNumber = i.InvitationOrderNumber;
        dto.InvitationStatus = i.InvitationStatus.ToString();
        dto.InvitationCustomerName = i.InvitationCustomerName;
        dto.InvitationCustomerPhone = i.InvitationCustomerPhone;
        dto.InvitationSlug = i.InvitationSlug;
        dto.InvitationTemplateId = i.TemplateId;
        dto.InvitationTemplateName = i.Template.TemplateName;
        dto.InvitationTotalPrice = i.InvitationTotalPrice;
        dto.InvitationEventDate = i.InvitationEventDate;
        dto.InvitationCreatedAt = Utc(i.InvitationCreatedAt);
        dto.InvitationRsvp = i.Features.Any(f => f.FeatureKey == InvitationAddOns.Rsvp);
        dto.InvitationWishes = i.Features.Any(f => f.FeatureKey == InvitationAddOns.Wishes);
        dto.InvitationHasFile = !string.IsNullOrEmpty(i.InvitationCustomFolder);
        return dto;
    }

    private async Task<AdminInvitationDetailsDto> ToDetails(Invitation i)
    {
        var dto = Fill(new AdminInvitationDetailsDto(), i);
        dto.InvitationManageToken = i.InvitationManageToken;
        dto.InvitationFileUploadedAt = Utc(i.InvitationCustomUploadedAt);
        dto.InvitationActivatedAt = Utc(i.InvitationActivatedAt);
        dto.InvitationRsvpCount = await _db.Rsvps.CountAsync(r => r.InvitationId == i.InvitationId);
        dto.InvitationWishesCount = await _db.Wishes.CountAsync(w => w.InvitationId == i.InvitationId);
        return dto;
    }
}
