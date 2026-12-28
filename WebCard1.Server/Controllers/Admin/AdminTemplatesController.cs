using System.IO.Compression;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;
using static WebCard1.Server.Dtos.TemplateDto;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers.Admin;

[Authorize]
[ApiController]
[Route("api/admin/templates")]
public class AdminTemplatesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly string _templatesRoot;
    private readonly string _coversRoot;

    // ===== الاحتياطات =====
    private const long MaxCoverSize = 5 * 1024 * 1024;        // 5MB
    private const long MaxZipSize = 20 * 1024 * 1024;         // 20MB
    private const long MaxUnzippedSize = 60 * 1024 * 1024;    // 60MB بعد الفك (حماية من zip bomb)
    private const int MaxZipEntries = 300;

    private static readonly HashSet<string> AllowedCoverExt = new() { ".jpg", ".jpeg", ".png", ".webp" };
    private static readonly HashSet<string> AllowedZipEntryExt = new()
    {
        ".html", ".css", ".js",
        ".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg",
        ".mp3", ".mp4", ".woff", ".woff2", ".ttf", ".otf",
        ".json" // og.json: إعدادات صورة معاينة الواتساب
    };

    private static readonly Regex FieldRegex = new(@"\{\{\s*(\w+)\s*\}\}", RegexOptions.Compiled);
    private static readonly Regex FeatureRegex = new(@"data-feature\s*=\s*[""']([\w-]+)[""']", RegexOptions.Compiled);

    public AdminTemplatesController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _templatesRoot = Path.Combine(env.ContentRootPath, "Storage", "Templates");
        _coversRoot = Path.Combine(env.ContentRootPath, "Storage", "Covers");
    }

    // GET api/admin/templates ← كل التصاميم (المفعّلة والموقفة)
    [HttpGet]
    public async Task<ActionResult<List<TemplateDto>>> GetAll()
    {
        var templates = await _db.Templates
            .Include(t => t.Features)
            .OrderByDescending(t => t.TemplateCreatedAt)
            .ToListAsync();

        var locked = (await _db.Invitations.Select(i => i.TemplateId).Distinct().ToListAsync()).ToHashSet();
        return templates.Select(t => ToDto(t, locked.Contains(t.TemplateId))).ToList();
    }

    // POST api/admin/templates ← رفع تصميم جديد
    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(30 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 30 * 1024 * 1024)]
    public async Task<ActionResult<TemplateDto>> Create([FromForm] TemplateCreateDto dto)
    {
        // 1) الاسم ما يتكرر
        var name = dto.TemplateName.Trim();
        if (await _db.Templates.AnyAsync(t => t.TemplateName == name))
            return Conflict("في تصميم بنفس الاسم.");

        // القسم لازم يكون موجود
        var category = await _db.Categories.FindAsync(dto.TemplateCategoryId);
        if (category == null) return BadRequest("اختار القسم.");

        // 2) فحص صورة الغلاف
        var coverExt = Path.GetExtension(dto.TemplateCoverImage.FileName).ToLowerInvariant();
        if (!AllowedCoverExt.Contains(coverExt))
            return BadRequest("صورة الغلاف لازم تكون jpg أو png أو webp.");
        if (dto.TemplateCoverImage.Length == 0 || dto.TemplateCoverImage.Length > MaxCoverSize)
            return BadRequest("حجم صورة الغلاف لازم يكون أقل من 5MB.");

        // 3) فحص الـ zip
        if (Path.GetExtension(dto.TemplateZip.FileName).ToLowerInvariant() != ".zip")
            return BadRequest("ملف التصميم لازم يكون zip.");
        if (dto.TemplateZip.Length == 0 || dto.TemplateZip.Length > MaxZipSize)
            return BadRequest("حجم ملف التصميم لازم يكون أقل من 20MB.");

        // 4) أسماء عشوائية
        var folderName = Guid.NewGuid().ToString("N");
        var destDir = Path.Combine(_templatesRoot, folderName);
        var coverFileName = $"{Guid.NewGuid():N}{coverExt}";
        var coverPath = Path.Combine(_coversRoot, coverFileName);

        try
        {
            // 5) فك الـ zip بأمان
            ExtractZipSafely(dto.TemplateZip, destDir);

            // 6) لازم يكون في index.html بأول الـ zip
            var indexPath = Path.Combine(destDir, "index.html");
            if (!System.IO.File.Exists(indexPath))
                throw new InvalidDataException("ما لقيت index.html بأول الـ zip. حدد الملفات نفسها وسوّيلهم zip، مش المجلد.");

            // 7) قراءة الفراغات والميزات من القالب
            var html = await System.IO.File.ReadAllTextAsync(indexPath);
            var fields = FieldRegex.Matches(html).Select(m => m.Groups[1].Value).Distinct().ToList();
            var featureKeys = FeatureRegex.Matches(html).Select(m => m.Groups[1].Value).Distinct().ToList();

            var features = await _db.Features
                .Where(f => featureKeys.Contains(f.FeatureKey))
                .ToListAsync();

            // 8) حفظ صورة الغلاف
            Directory.CreateDirectory(_coversRoot);
            await using (var fs = System.IO.File.Create(coverPath))
                // تصغير صورة الغلاف (عرض 720 بكسل كافي حتى للآيفون)
            await dto.TemplateCoverImage.CopyToAsync(fs);
                await ImageOptimizer.OptimizeFileAsync(coverPath, 720);

            // 9) الحفظ بالداتابيس
            var template = new Template
            {
                TemplateName = name,
                TemplateCategory = category.CategoryName,
                CategoryId = category.CategoryId,
                TemplateBasePrice = dto.TemplateBasePrice,
                TemplateFolderName = folderName,
                TemplatePreviewImageUrl = $"/covers/{coverFileName}",
                TemplateFieldsJson = JsonSerializer.Serialize(fields),
                Features = features
            };

            _db.Templates.Add(template);
            await _db.SaveChangesAsync();

            var result = ToDto(template);
            foreach (var key in featureKeys.Except(features.Select(f => f.FeatureKey)))
                result.TemplateWarnings.Add($"الميزة '{key}' مش معروفة بالسيستم وتم تجاهلها.");
            if (fields.Count == 0)
                result.TemplateWarnings.Add("ما لقيت ولا فراغ {{...}} بالقالب.");

            return CreatedAtAction(nameof(GetAll), new { id = template.TemplateId }, result);
        }
        catch (InvalidDataException ex)
        {
            Cleanup(destDir, coverPath);
            return BadRequest(ex.Message);
        }
        catch
        {
            Cleanup(destDir, coverPath);
            throw;
        }
    }

    // PUT api/admin/templates/5 ← تعديل الاسم والفئة والسعر
    [HttpPut("{id:int}")]
    public async Task<ActionResult<TemplateDto>> Update(int id, TemplateUpdateDto dto)
    {
        var template = await _db.Templates.Include(t => t.Features).FirstOrDefaultAsync(t => t.TemplateId == id);
        if (template == null) return NotFound();

        var name = dto.TemplateName.Trim();
        if (await _db.Templates.AnyAsync(t => t.TemplateName == name && t.TemplateId != id))
            return Conflict("في تصميم بنفس الاسم.");

        var category = await _db.Categories.FindAsync(dto.TemplateCategoryId);
        if (category == null) return BadRequest("اختار القسم.");

        template.TemplateName = name;
        template.TemplateCategory = category.CategoryName;
        template.CategoryId = category.CategoryId;
        template.TemplateBasePrice = dto.TemplateBasePrice;
        await _db.SaveChangesAsync();

        return ToDto(template, await IsLocked(id));
    }

    // POST api/admin/templates/5/files ← استبدال ملف التصميم و/أو صورة الغلاف
    // بس قبل أول طلب، عشان ما تخرب دعوة زبون مدفوعة
    [HttpPost("{id:int}/files")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(30 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 30 * 1024 * 1024)]
    public async Task<ActionResult<TemplateDto>> ReplaceFiles(int id, [FromForm] TemplateReplaceFilesDto dto)
    {
        var template = await _db.Templates.Include(t => t.Features).FirstOrDefaultAsync(t => t.TemplateId == id);
        if (template == null) return NotFound();

        if (dto.TemplateZip == null && dto.TemplateCoverImage == null)
            return BadRequest("اختار ملف التصميم أو صورة الغلاف.");

        if (await IsLocked(id))
            return Conflict("هالتصميم عليه طلبات، فمثبّت وما بينفع تستبدل ملفاته.");

        // فحص الملفات قبل ما نلمس إشي
        string? coverExt = null;
        if (dto.TemplateCoverImage != null)
        {
            coverExt = Path.GetExtension(dto.TemplateCoverImage.FileName).ToLowerInvariant();
            if (!AllowedCoverExt.Contains(coverExt))
                return BadRequest("صورة الغلاف لازم تكون jpg أو png أو webp.");
            if (dto.TemplateCoverImage.Length == 0 || dto.TemplateCoverImage.Length > MaxCoverSize)
                return BadRequest("حجم صورة الغلاف لازم يكون أقل من 5MB.");
        }
        if (dto.TemplateZip != null)
        {
            if (Path.GetExtension(dto.TemplateZip.FileName).ToLowerInvariant() != ".zip")
                return BadRequest("ملف التصميم لازم يكون zip.");
            if (dto.TemplateZip.Length == 0 || dto.TemplateZip.Length > MaxZipSize)
                return BadRequest("حجم ملف التصميم لازم يكون أقل من 20MB.");
        }

        // الجديد بينحط بمكان جديد، والقديم بينمسح بس بعد ما ينجح الحفظ
        string? newDir = null, newFolder = null, newCoverPath = null, newCoverName = null;
        var warnings = new List<string>();

        try
        {
            if (dto.TemplateZip != null)
            {
                newFolder = Guid.NewGuid().ToString("N");
                newDir = Path.Combine(_templatesRoot, newFolder);
                ExtractZipSafely(dto.TemplateZip, newDir);

                var indexPath = Path.Combine(newDir, "index.html");
                if (!System.IO.File.Exists(indexPath))
                    throw new InvalidDataException("ما لقيت index.html بأول الـ zip. حدد الملفات نفسها وسوّيلهم zip، مش المجلد.");

                var html = await System.IO.File.ReadAllTextAsync(indexPath);
                var fields = FieldRegex.Matches(html).Select(m => m.Groups[1].Value).Distinct().ToList();
                var featureKeys = FeatureRegex.Matches(html).Select(m => m.Groups[1].Value).Distinct().ToList();
                var features = await _db.Features.Where(f => featureKeys.Contains(f.FeatureKey)).ToListAsync();

                // تنبيه إذا في فراغات كانت بالنسخة القديمة واختفت
                var oldFields = JsonSerializer.Deserialize<List<string>>(template.TemplateFieldsJson) ?? new();
                var missing = oldFields.Except(fields).ToList();
                if (missing.Count > 0)
                    warnings.Add("فراغات كانت بالنسخة القديمة ومش موجودة بالجديدة: " + string.Join("، ", missing));
                foreach (var key in featureKeys.Except(features.Select(f => f.FeatureKey)))
                    warnings.Add($"الميزة '{key}' مش معروفة بالسيستم وتم تجاهلها.");
                if (fields.Count == 0)
                    warnings.Add("ما لقيت ولا فراغ {{...}} بالقالب.");

                template.TemplateFieldsJson = JsonSerializer.Serialize(fields);
                template.Features.Clear();
                template.Features.AddRange(features);
            }

            if (dto.TemplateCoverImage != null)
            {
                newCoverName = $"{Guid.NewGuid():N}{coverExt}";
                newCoverPath = Path.Combine(_coversRoot, newCoverName);
                Directory.CreateDirectory(_coversRoot);
                await using (var fs = System.IO.File.Create(newCoverPath))
                    await dto.TemplateCoverImage.CopyToAsync(fs);
                await ImageOptimizer.OptimizeFileAsync(newCoverPath, 720);
            }

            var oldFolder = template.TemplateFolderName;
            var oldCoverUrl = template.TemplatePreviewImageUrl;

            if (newFolder != null) template.TemplateFolderName = newFolder;
            if (newCoverName != null) template.TemplatePreviewImageUrl = $"/covers/{newCoverName}";
            await _db.SaveChangesAsync();

            // تنظيف القديم
            if (newFolder != null)
                Cleanup(Path.Combine(_templatesRoot, oldFolder), "");
            if (newCoverName != null && oldCoverUrl?.StartsWith("/covers/") == true)
                Cleanup("", Path.Combine(_coversRoot, Path.GetFileName(oldCoverUrl)));

            var result = ToDto(template, false);
            result.TemplateWarnings.AddRange(warnings);
            return result;
        }
        catch (InvalidDataException ex)
        {
            Cleanup(newDir ?? "", newCoverPath ?? "");
            return BadRequest(ex.Message);
        }
        catch
        {
            Cleanup(newDir ?? "", newCoverPath ?? "");
            throw;
        }
    }

    // PATCH api/admin/templates/5/toggle ← تفعيل / إيقاف (بدل الحذف)
    [HttpPatch("{id:int}/toggle")]
    public async Task<ActionResult<TemplateDto>> ToggleActive(int id)
    {
        var template = await _db.Templates.Include(t => t.Features).FirstOrDefaultAsync(t => t.TemplateId == id);
        if (template == null) return NotFound();

        template.TemplateIsActive = !template.TemplateIsActive;
        await _db.SaveChangesAsync();
        return ToDto(template, await IsLocked(id));
    }

    // ===== دوال مساعدة =====

    // بنستخدمها كمان لرفع الدعوات الجاهزة (AdminInvitationsController)
    internal static void ExtractZipSafely(IFormFile zipFile, string destDir)
    {
        Directory.CreateDirectory(destDir);
        var fullDest = Path.GetFullPath(destDir) + Path.DirectorySeparatorChar;

        using var stream = zipFile.OpenReadStream();
        using var archive = new ZipArchive(stream, ZipArchiveMode.Read);

        if (archive.Entries.Count > MaxZipEntries)
            throw new InvalidDataException("الـ zip فيه ملفات كثير.");

        long totalSize = 0;
        foreach (var entry in archive.Entries)
        {
            if (string.IsNullOrEmpty(entry.Name)) continue; // مجلد

            var ext = Path.GetExtension(entry.Name).ToLowerInvariant();
            if (!AllowedZipEntryExt.Contains(ext))
                throw new InvalidDataException($"نوع ملف مش مسموح: {entry.FullName}");

            totalSize += entry.Length;
            if (totalSize > MaxUnzippedSize)
                throw new InvalidDataException("حجم الملفات بعد الفك كبير كثير.");

            // حماية من المسارات اللي بتطلع برا المجلد (../../)
            var targetPath = Path.GetFullPath(Path.Combine(destDir, entry.FullName));
            if (!targetPath.StartsWith(fullDest, StringComparison.OrdinalIgnoreCase))
                throw new InvalidDataException($"مسار ملف مش آمن: {entry.FullName}");

            Directory.CreateDirectory(Path.GetDirectoryName(targetPath)!);
            entry.ExtractToFile(targetPath, overwrite: false);
        }
    }

    private Task<bool> IsLocked(int templateId) =>
        _db.Invitations.AnyAsync(i => i.TemplateId == templateId);

    private static void Cleanup(string dir, string file)
    {
        try { if (!string.IsNullOrEmpty(dir) && Directory.Exists(dir)) Directory.Delete(dir, true); } catch { }
        try { if (!string.IsNullOrEmpty(file) && System.IO.File.Exists(file)) System.IO.File.Delete(file); } catch { }
    }

    private static TemplateDto ToDto(Template t, bool locked = false) => new()
    {
        TemplateIsLocked = locked,
        TemplateId = t.TemplateId,
        TemplateName = t.TemplateName,
        TemplateCategory = t.TemplateCategory,
        TemplateCategoryId = t.CategoryId,
        TemplateBasePrice = t.TemplateBasePrice,
        TemplatePreviewImageUrl = t.TemplatePreviewImageUrl,
        TemplateIsActive = t.TemplateIsActive,
        TemplateCreatedAt = t.TemplateCreatedAt,
        TemplateFields = JsonSerializer.Deserialize<List<string>>(t.TemplateFieldsJson) ?? new(),
        TemplateFeatureKeys = t.Features.Select(f => f.FeatureKey).ToList()
    };
}