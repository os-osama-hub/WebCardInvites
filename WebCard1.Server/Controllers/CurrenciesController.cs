using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

[ApiController]
[Route("api/currencies")]
public class CurrenciesController : ControllerBase
{
    private readonly AppDbContext _db;

    public CurrenciesController(AppDbContext db) => _db = db;

    // GET api/currencies ← الدول + العملات المفعّلة وأسعارها
    [HttpGet]
    public async Task<CurrencyCatalogDto> Get()
    {
        var currencies = await _db.Currencies.AsNoTracking()
            .Where(c => c.CurrencyIsActive)
            .OrderBy(c => c.CurrencySortOrder)
            .Select(c => new CurrencyDto
            {
                CurrencyCode = c.CurrencyCode,
                CurrencyNameAr = c.CurrencyNameAr,
                CurrencySymbolAr = c.CurrencySymbolAr,
                CurrencyRatePerJod = c.CurrencyRatePerJod,
                CurrencyRoundStep = c.CurrencyRoundStep
            })
            .ToListAsync();

        var active = currencies.Select(c => c.CurrencyCode).ToHashSet();

        return new CurrencyCatalogDto
        {
            Currencies = currencies,
            // إذا عملة دولة موقّفة، بتدفع بالدولار
            Countries = CountryCatalog.All.Select(c => new CountryDto
            {
                CountryCode = c.Code,
                CountryNameAr = c.NameAr,
                CountryCurrencyCode = active.Contains(c.CurrencyCode) ? c.CurrencyCode : "USD",
                CountryPaysByCliq = CountryCatalog.PaysByCliq(c.Code)
            }).ToList()
        };
    }
}