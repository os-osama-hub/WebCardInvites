using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Models;

namespace WebCard1.Server.Services;

// شغل تلقائي بالخلفية (أول ما يشتغل السيرفر، وبعدين كل 6 ساعات):
// 1) الدعوات المفعّلة اللي مرّ على مناسبتها أكثر من (ExpireAfterDays) يوم ← منتهية
// 2) الطلبات اللي ما انرفع إلها إيصال من أكثر من (DeleteUnpaidAfterDays) يوم ← بتنحذف، ورابطها برجع متاح
public class InvitationCleanupService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);

    private readonly IServiceScopeFactory _scopes;
    private readonly ILogger<InvitationCleanupService> _log;

    public InvitationCleanupService(IServiceScopeFactory scopes, ILogger<InvitationCleanupService> log)
    {
        _scopes = scopes;
        _log = log;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // استنى شوي لحد ما يخلص تشغيل الموقع
        try { await Task.Delay(TimeSpan.FromSeconds(20), stoppingToken); }
        catch (OperationCanceledException) { return; }

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await RunOnceAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogError(ex, "فشل التنظيف التلقائي للدعوات");
            }

            try { await Task.Delay(Interval, stoppingToken); }
            catch (OperationCanceledException) { return; }
        }
    }

    public async Task RunOnceAsync(CancellationToken ct = default)
    {
        using var scope = _scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var expireDays = await DaysSettingAsync(db, "ExpireAfterDays", 30, ct);
        var deleteDays = await DaysSettingAsync(db, "DeleteUnpaidAfterDays", 15, ct);

        // 1) انتهاء الدعوات بعد المناسبة
        var lastEventDate = DateTime.Today.AddDays(-expireDays);
        var expired = await db.Invitations
            .Where(i => i.InvitationStatus == InvitationStatus.Active && i.InvitationEventDate < lastEventDate)
            .ExecuteUpdateAsync(s => s.SetProperty(i => i.InvitationStatus, InvitationStatus.Expired), ct);

        // 2) حذف الطلبات المتروكة بدون إيصال
        var lastCreated = DateTime.UtcNow.AddDays(-deleteDays);
        var deleted = await db.Invitations
            .Where(i => i.InvitationStatus == InvitationStatus.PendingPayment
                     && i.InvitationPaymentProofUrl == null
                     && i.InvitationCreatedAt < lastCreated)
            .ExecuteDeleteAsync(ct);

        if (expired > 0 || deleted > 0)
            _log.LogInformation("التنظيف التلقائي: {Expired} دعوة انتهت، {Deleted} طلب بدون إيصال انحذف", expired, deleted);
    }

    private static async Task<int> DaysSettingAsync(AppDbContext db, string key, int fallback, CancellationToken ct)
    {
        var value = await db.SiteSettings.AsNoTracking()
            .Where(s => s.SiteSettingKey == key)
            .Select(s => s.SiteSettingValue)
            .FirstOrDefaultAsync(ct);
        return int.TryParse(value, out var d) && d > 0 ? d : fallback;
    }
}