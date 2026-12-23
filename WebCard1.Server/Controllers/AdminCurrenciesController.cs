using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;

namespace WebCard1.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/currencies")]
public class AdminCurrenciesController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminCurrenciesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<List<AdminCurrencyDto>> GetAll() =>
        await _db.Currencies.AsNoTracking()
            .OrderBy(c => c.CurrencySortOrder)
            .Select(c => ToDto(c))
            .ToListAsync();

    // PUT api/admin/currencies/SAR
    [HttpPut("{code}")]
    public async Task<ActionResult<AdminCurrencyDto>> Update(string code, CurrencyUpdateDto dto)
    {
        code = code.Trim().ToUpperInvariant();

        if (code == "JOD")
            return BadRequest("الدينار هو العملة الأساسية وما بيتعدّل");

        if (code == "USD" && !dto.CurrencyIsActive)
            return BadRequest("الدولار ما بينوقّف، لأنه العملة الاحتياطية لباقي الدول");

        var c = await _db.Currencies.FindAsync(code);
        if (c == null) return NotFound();

        c.CurrencyRatePerJod = dto.CurrencyRatePerJod;
        c.CurrencyRoundStep = dto.CurrencyRoundStep;
        c.CurrencyIsActive = dto.CurrencyIsActive;
        c.CurrencyUpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return ToDto(c);
    }

    private static AdminCurrencyDto ToDto(Currency c) => new()
    {
        CurrencyCode = c.CurrencyCode,
        CurrencyNameAr = c.CurrencyNameAr,
        CurrencySymbolAr = c.CurrencySymbolAr,
        CurrencyRatePerJod = c.CurrencyRatePerJod,
        CurrencyRoundStep = c.CurrencyRoundStep,
        CurrencyIsActive = c.CurrencyIsActive,
        CurrencySortOrder = c.CurrencySortOrder,
        CurrencyUpdatedAt = c.CurrencyUpdatedAt
    };
}