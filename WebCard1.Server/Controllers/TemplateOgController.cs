using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;

namespace WebCard1.Server.Controllers;

// إعدادات صورة معاينة الواتساب لكل تصميم (assets/og.json + assets/og-bg.jpg)
// المتصفح بيستعملها ليرسم أسماء العرسان والتاريخ على الخلفية
[ApiController]
[Route("api/templates")]
public class TemplateOgController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly string _templatesRoot;

    public TemplateOgController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _templatesRoot = Path.Combine(env.ContentRootPath, "Storage", "Templates");
    }

    // GET api/templates/5/og ← { background, config } أو 404 إذا التصميم ما إله معاينة خاصة
    [HttpGet("{id:int}/og")]
    public async Task<IActionResult> Get(int id)
    {
        var folder = await _db.Templates.AsNoTracking()
            .Where(t => t.TemplateId == id)
            .Select(t => t.TemplateFolderName)
            .FirstOrDefaultAsync();
        if (folder == null) return NotFound();

        var assets = Path.Combine(_templatesRoot, folder, "assets");
        var jsonPath = Path.Combine(assets, "og.json");
        if (!System.IO.File.Exists(jsonPath) || !System.IO.File.Exists(Path.Combine(assets, "og-bg.jpg")))
            return NotFound();

        var json = await System.IO.File.ReadAllTextAsync(jsonPath);
        if (json.Length > 20_000) return NotFound();

        // منرجّع الإعدادات زي ما هي (JSON)، مع مسار الخلفية والمجلد
        var payload = $"{{\"background\":\"/t/{folder}/assets/og-bg.jpg\",\"base\":\"/t/{folder}/\",\"config\":{json}}}";
        return Content(payload, "application/json");
    }
}
