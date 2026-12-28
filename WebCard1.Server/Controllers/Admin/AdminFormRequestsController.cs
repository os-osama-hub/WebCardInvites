using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers.Admin;

// طلبات الفورم اللي بعتوها الزباين (معلومات بس)
[Authorize]
[ApiController]
[Route("api/admin/form-requests")]
public class AdminFormRequestsController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminFormRequestsController(AppDbContext db) => _db = db;

    // GET api/admin/form-requests ← الأحدث أول
    [HttpGet]
    public async Task<List<FormRequest>> GetAll()
    {
        var list = await _db.FormRequests.AsNoTracking()
            .OrderByDescending(r => r.FormRequestCreatedAt)
            .Take(300)
            .ToListAsync();

        foreach (var r in list)
            r.FormRequestCreatedAt = DateTime.SpecifyKind(r.FormRequestCreatedAt, DateTimeKind.Utc);
        return list;
    }

    // GET api/admin/form-requests/new-count ← عدد اللي لسا ما خلصتهم (للقائمة)
    [HttpGet("new-count")]
    public async Task<int> NewCount() =>
        await _db.FormRequests.CountAsync(r => !r.FormRequestIsHandled);

    // PATCH api/admin/form-requests/5/handled ← خلصته ✓ / رجّعه
    [HttpPatch("{id:int}/handled")]
    public async Task<ActionResult<FormRequest>> ToggleHandled(int id)
    {
        var r = await _db.FormRequests.FirstOrDefaultAsync(x => x.FormRequestId == id);
        if (r == null) return NotFound();

        r.FormRequestIsHandled = !r.FormRequestIsHandled;
        await _db.SaveChangesAsync();
        r.FormRequestCreatedAt = DateTime.SpecifyKind(r.FormRequestCreatedAt, DateTimeKind.Utc);
        return r;
    }

    // DELETE api/admin/form-requests/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var r = await _db.FormRequests.FirstOrDefaultAsync(x => x.FormRequestId == id);
        if (r == null) return NotFound();

        _db.FormRequests.Remove(r);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
