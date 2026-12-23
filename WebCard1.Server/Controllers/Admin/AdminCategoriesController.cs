using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers.Admin;

// إدارة أقسام التصاميم (إضافة، تعديل، ترتيب، إخفاء، حذف الفاضي)
[Authorize]
[ApiController]
[Route("api/admin/categories")]
public class AdminCategoriesController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminCategoriesController(AppDbContext db) => _db = db;

    // GET api/admin/categories ← كل الأقسام مع عدد تصاميمها
    [HttpGet]
    public async Task<List<AdminCategoryDto>> GetAll()
    {
        return await _db.Categories.AsNoTracking()
            .OrderBy(c => c.CategorySortOrder).ThenBy(c => c.CategoryId)
            .Select(c => new AdminCategoryDto
            {
                CategoryId = c.CategoryId,
                CategoryName = c.CategoryName,
                CategorySortOrder = c.CategorySortOrder,
                CategoryIsVisible = c.CategoryIsVisible,
                CategoryTemplatesCount = c.Templates.Count,
                CategoryActiveTemplatesCount = c.Templates.Count(t => t.TemplateIsActive)
            })
            .ToListAsync();
    }

    // POST api/admin/categories ← قسم جديد (بينحط بالآخر)
    [HttpPost]
    public async Task<ActionResult<AdminCategoryDto>> Create(CategorySaveDto dto)
    {
        var name = dto.CategoryName.Trim();
        if (name.Length == 0) return BadRequest("اكتب اسم القسم.");
        if (await _db.Categories.AnyAsync(c => c.CategoryName == name))
            return Conflict("في قسم بنفس الاسم.");

        var last = await _db.Categories.MaxAsync(c => (int?)c.CategorySortOrder) ?? 0;
        var category = new Category { CategoryName = name, CategorySortOrder = last + 1 };
        _db.Categories.Add(category);
        await _db.SaveChangesAsync();

        return await GetOne(category.CategoryId);
    }

    // PUT api/admin/categories/5 ← تعديل الاسم (بيتطبّق على كل تصاميمه)
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminCategoryDto>> Rename(int id, CategorySaveDto dto)
    {
        var category = await _db.Categories.Include(c => c.Templates).FirstOrDefaultAsync(c => c.CategoryId == id);
        if (category == null) return NotFound();

        var name = dto.CategoryName.Trim();
        if (name.Length == 0) return BadRequest("اكتب اسم القسم.");
        if (await _db.Categories.AnyAsync(c => c.CategoryName == name && c.CategoryId != id))
            return Conflict("في قسم بنفس الاسم.");

        category.CategoryName = name;
        foreach (var t in category.Templates) t.TemplateCategory = name;   // نسخة الاسم عند التصاميم
        await _db.SaveChangesAsync();

        return await GetOne(id);
    }

    // PATCH api/admin/categories/5/toggle ← إظهار / إخفاء
    [HttpPatch("{id:int}/toggle")]
    public async Task<ActionResult<AdminCategoryDto>> Toggle(int id)
    {
        var category = await _db.Categories.FindAsync(id);
        if (category == null) return NotFound();

        category.CategoryIsVisible = !category.CategoryIsVisible;
        await _db.SaveChangesAsync();

        return await GetOne(id);
    }

    // PATCH api/admin/categories/5/move?dir=up ← تحريك لفوق أو لتحت
    [HttpPatch("{id:int}/move")]
    public async Task<ActionResult<List<AdminCategoryDto>>> Move(int id, [FromQuery] string dir)
    {
        var all = await _db.Categories
            .OrderBy(c => c.CategorySortOrder).ThenBy(c => c.CategoryId)
            .ToListAsync();

        var index = all.FindIndex(c => c.CategoryId == id);
        if (index < 0) return NotFound();

        var target = dir == "up" ? index - 1 : index + 1;
        if (target >= 0 && target < all.Count)
            (all[index], all[target]) = (all[target], all[index]);

        // إعادة ترقيم الكل عشان ما يصير في ترتيب مكرر
        for (var i = 0; i < all.Count; i++) all[i].CategorySortOrder = i + 1;
        await _db.SaveChangesAsync();

        return await GetAll();
    }

    // DELETE api/admin/categories/5 ← بس إذا ما فيه ولا تصميم
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var category = await _db.Categories.FindAsync(id);
        if (category == null) return NotFound();

        if (await _db.Templates.AnyAsync(t => t.CategoryId == id))
            return Conflict("القسم فيه تصاميم. انقلهم لقسم ثاني أول، أو اخفيه بدل الحذف.");

        _db.Categories.Remove(category);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private async Task<AdminCategoryDto> GetOne(int id) =>
        (await GetAll()).First(c => c.CategoryId == id);
}
