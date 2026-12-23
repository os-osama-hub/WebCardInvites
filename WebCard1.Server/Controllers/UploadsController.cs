using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using WebCard1.Server.Dtos;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/uploads")]
[EnableRateLimiting("uploads")]
public class UploadsController : ControllerBase
{
    private readonly string _uploadsRoot;

    private const long MaxImageSize = 5 * 1024 * 1024;    // 5MB
    private const long MaxAudioSize = 10 * 1024 * 1024;   // 10MB

    private static readonly HashSet<string> ImageExt = new() { ".jpg", ".jpeg", ".png", ".webp" };
    private static readonly HashSet<string> AudioExt = new() { ".mp3", ".m4a" };

    public UploadsController(IWebHostEnvironment env)
    {
        _uploadsRoot = Path.Combine(env.ContentRootPath, "Storage", "Uploads");
    }

    // POST api/uploads ← صورة القاعة أو الأغنية
    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(12 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 12 * 1024 * 1024)]
    public async Task<ActionResult<UploadResultDto>> Upload([FromForm] UploadDto dto)
    {
        var file = dto.UploadFile;
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (file.Length == 0) return BadRequest("الملف فاضي.");

        if (dto.UploadKind == "image")
        {
            if (!ImageExt.Contains(ext)) return BadRequest("الصورة لازم تكون jpg أو png أو webp.");
            if (file.Length > MaxImageSize) return BadRequest("حجم الصورة لازم يكون أقل من 5MB.");
        }
        else if (dto.UploadKind == "audio")
        {
            if (!AudioExt.Contains(ext)) return BadRequest("المقطع الصوتي لازم يكون mp3 أو m4a.");
            if (file.Length > MaxAudioSize) return BadRequest("حجم المقطع لازم يكون أقل من 10MB.");
        }
        else
        {
            return BadRequest("نوع الملف مش معروف.");
        }

        // فحص أول بايتات من الملف (مش بس الاسم)
        var header = new byte[12];
        await using (var s = file.OpenReadStream())
            await s.ReadAsync(header);

        if (!LooksValid(ext, header))
            return BadRequest("الملف مش صورة أو صوت حقيقي.");

        Directory.CreateDirectory(_uploadsRoot);
        var name = $"{Guid.NewGuid():N}{(ext == ".jpeg" ? ".jpg" : ext)}";

        await using (var fs = System.IO.File.Create(Path.Combine(_uploadsRoot, name)))
            await file.CopyToAsync(fs);
        // تصغير صورة القاعة إذا كبيرة
        if (dto.UploadKind == "image")
            await ImageOptimizer.OptimizeFileAsync(Path.Combine(_uploadsRoot, name), 1600);

        return new UploadResultDto { UploadUrl = $"/uploads/{name}" };
    }

    private static bool LooksValid(string ext, byte[] h) => ext switch
    {
        ".jpg" or ".jpeg" => h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF,
        ".png" => h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47,
        ".webp" => h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P',
        ".mp3" => (h[0] == 'I' && h[1] == 'D' && h[2] == '3') || (h[0] == 0xFF && (h[1] & 0xE0) == 0xE0),
        ".m4a" => h[4] == 'f' && h[5] == 't' && h[6] == 'y' && h[7] == 'p',
        _ => false
    };
}