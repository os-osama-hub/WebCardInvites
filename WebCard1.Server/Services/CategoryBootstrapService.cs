using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Models;

namespace WebCard1.Server.Services;

// مرة وحدة وقت التشغيل: التصاميم القديمة اللي قسمها نص بس
// بيتعملها قسم حقيقي بجدول الأقسام وبتنربط فيه
public class CategoryBootstrapService : BackgroundService
{
    private readonly IServiceScopeFactory _scopes;
    private readonly ILogger<CategoryBootstrapService> _log;

    public CategoryBootstrapService(IServiceScopeFactory scopes, ILogger<CategoryBootstrapService> log)
    {
        _scopes = scopes;
        _log = log;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try
        {
            using var scope = _scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var orphans = await db.Templates
                .Where(t => t.CategoryId == null)
                .OrderBy(t => t.TemplateCreatedAt)
                .ToListAsync(ct);
            if (orphans.Count == 0) return;

            var categories = await db.Categories.ToListAsync(ct);
            var nextOrder = categories.Count == 0 ? 1 : categories.Max(c => c.CategorySortOrder) + 1;

            foreach (var t in orphans)
            {
                var name = string.IsNullOrWhiteSpace(t.TemplateCategory) ? "عرس" : t.TemplateCategory.Trim();
                var category = categories.FirstOrDefault(c => c.CategoryName == name);
                if (category == null)
                {
                    category = new Category { CategoryName = name, CategorySortOrder = nextOrder++ };
                    categories.Add(category);
                    db.Categories.Add(category);
                }
                t.Category = category;
                t.TemplateCategory = name;
            }

            await db.SaveChangesAsync(ct);
            _log.LogInformation("[categories] ربطت {Count} تصميم بأقسامهم", orphans.Count);
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "[categories] ما زبط تحويل الأقسام القديمة");
        }
    }
}
