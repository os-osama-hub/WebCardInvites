using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/categories")]
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _db;

    public CategoriesController(AppDbContext db) => _db = db;

    // GET api/categories ← الأقسام الظاهرة اللي فيها تصاميم شغالة، بالترتيب
    [HttpGet]
    public async Task<List<CategoryDto>> GetVisible()
    {
        return await _db.Categories.AsNoTracking()
            .Where(c => c.CategoryIsVisible && c.Templates.Any(t => t.TemplateIsActive))
            .OrderBy(c => c.CategorySortOrder).ThenBy(c => c.CategoryId)
            .Select(c => new CategoryDto { CategoryId = c.CategoryId, CategoryName = c.CategoryName })
            .ToListAsync();
    }
}
