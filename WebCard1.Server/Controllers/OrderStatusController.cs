using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Data;
using WebCard1.Server.Dtos;
using WebCard1.Server.Models;
using WebCard1.Server.Services;

namespace WebCard1.Server.Controllers;

// كل شي بخص طلب معيّن عن طريق رابط الإدارة الخاص بالزبون (32 حرف)
[ApiController]
[Route("api/orders/{token:length(32)}")]
[EnableRateLimiting("public")]
public class OrderStatusController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly NotificationService _notifier;
    private readonly string _proofsRoot;
    private const long MaxProofSize = 8 * 1024 * 1024; // 8MB

    public OrderStatusController(AppDbContext db, NotificationService notifier, IWebHostEnvironment env)
    {
        _db = db;
        _notifier = notifier;
        // مجلد خاص، مش مكشوف للناس (ما في UseStaticFiles إله)
        _proofsRoot = Path.Combine(env.ContentRootPath, "Storage", "Proofs");
    }
    // GET api/orders/{token} ← حالة الطلب ومعلومات الدفع
    [HttpGet]
    public async Task<ActionResult<OrderDetailsDto>> Get(string token)
    {
        var inv = await _db.Invitations.AsNoTracking()
            .Include(i => i.Template)
            .FirstOrDefaultAsync(i => i.InvitationManageToken == token);

        if (inv == null) return NotFound();

        var settings = await _db.SiteSettings.AsNoTracking()
            .Where(s => s.SiteSettingIsPublic)
            .ToDictionaryAsync(s => s.SiteSettingKey, s => s.SiteSettingValue);

        var symbol = await _db.Currencies.AsNoTracking()
            .Where(c => c.CurrencyCode == inv.InvitationCurrencyCode)
            .Select(c => c.CurrencySymbolAr)
            .FirstOrDefaultAsync() ?? inv.InvitationCurrencyCode;

        return new OrderDetailsDto
        {
            OrderNumber = inv.InvitationOrderNumber,
            OrderStatus = inv.InvitationStatus.ToString(),
            OrderTotalPrice = inv.InvitationTotalPrice,
            OrderSlug = inv.InvitationSlug,
            OrderTemplateName = inv.Template.TemplateName,
            OrderCoverUrl = inv.Template.TemplatePreviewImageUrl,
            OrderCustomerName = inv.InvitationCustomerName,
            OrderEventDate = inv.InvitationEventDate,
            OrderAdminNote = inv.InvitationStatus == InvitationStatus.Rejected ? inv.InvitationAdminNote : null,
            OrderInvitationUrl = inv.InvitationStatus == InvitationStatus.Active
                ? $"{Request.Scheme}://{Request.Host}/i/{inv.InvitationSlug}"
                : null,
            OrderPaymentMethod = inv.InvitationPaymentMethod.ToString(),
            OrderCountryCode = inv.InvitationCountryCode,
            OrderCountryNameAr = CountryCatalog.Find(inv.InvitationCountryCode)?.NameAr ?? "",
            OrderCurrencyCode = inv.InvitationCurrencyCode,
            OrderCurrencySymbol = symbol,
            OrderAmountInCurrency = OrderMoney.Amount(inv),
            OrderTransferSenderName = inv.InvitationTransferSenderName,
            OrderTransferMtcn = inv.InvitationTransferMtcn,
            PaymentCliqAlias = settings.GetValueOrDefault("CliqAlias") ?? "",
            PaymentCliqReceiverName = settings.GetValueOrDefault("CliqReceiverName") ?? "",
            PaymentBusinessWhatsApp = settings.GetValueOrDefault("BusinessWhatsApp") ?? "",
            PaymentDeliveryHours = int.TryParse(settings.GetValueOrDefault("DeliveryHours"), out var h) ? h : 12,
            PaymentTransferReceiverName = settings.GetValueOrDefault("TransferReceiverName") ?? "",
            PaymentTransferReceiverCity = settings.GetValueOrDefault("TransferReceiverCity") ?? "",
            PaymentTransferReceiverPhone = settings.GetValueOrDefault("TransferReceiverPhone") ?? ""
        };
    }

    // POST api/orders/{token}/payment-proof ← رفع صورة الإيصال (CliQ أو حوالة)
    [HttpPost("payment-proof")]
    [EnableRateLimiting("uploads")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 10 * 1024 * 1024)]
    public async Task<IActionResult> UploadProof(string token, [FromForm] PaymentProofDto dto)
    {
        var inv = await _db.Invitations.FirstOrDefaultAsync(i => i.InvitationManageToken == token);
        if (inv == null) return NotFound();

        // بس إذا بانتظار الدفع، أو مرفوض وبده يرفع مرة ثانية
        if (inv.InvitationStatus is not (InvitationStatus.PendingPayment or InvitationStatus.Rejected))
            return BadRequest("الطلب ما بيحتاج دفع هلأ.");

        var file = dto.PaymentProofFile;
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (file.Length == 0) return BadRequest("الملف فاضي.");
        if (!FileChecks.ImageExt.Contains(ext)) return BadRequest("صورة الوصل لازم تكون jpg أو png أو webp.");
        if (file.Length > MaxProofSize) return BadRequest("حجم الصورة لازم يكون أقل من 8MB.");
        if (!await FileChecks.IsRealImageAsync(file)) return BadRequest("الملف مش صورة حقيقية.");

        // الحوالة: اسم المرسل ورقم الحوالة إجباريين
        string? senderName = null, mtcn = null;
        if (inv.InvitationPaymentMethod == PaymentMethod.Transfer)
        {
            senderName = (dto.PaymentSenderName ?? "").Trim();
            mtcn = new string((dto.PaymentMtcn ?? "").Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();

            if (senderName.Length < 3) return BadRequest("اكتب اسم المرسل زي ما هو على الحوالة.");
            if (mtcn.Length < 6 || mtcn.Length > 20) return BadRequest("رقم الحوالة (MTCN) مش صحيح.");
        }

        Directory.CreateDirectory(_proofsRoot);
        var name = $"{Guid.NewGuid():N}{(ext == ".jpeg" ? ".jpg" : ext)}";

        await using (var fs = System.IO.File.Create(Path.Combine(_proofsRoot, name)))
            await file.CopyToAsync(fs);

        // إذا كان في وصل قديم (طلب مرفوض)، منحذفه
        if (!string.IsNullOrEmpty(inv.InvitationPaymentProofUrl))
        {
            var old = Path.Combine(_proofsRoot, Path.GetFileName(inv.InvitationPaymentProofUrl));
            if (System.IO.File.Exists(old)) System.IO.File.Delete(old);
        }

        inv.InvitationPaymentProofUrl = name;                 // اسم الملف بس (مش رابط عام)
        inv.InvitationStatus = InvitationStatus.PaymentSubmitted;
        inv.InvitationPaymentSubmittedAt = DateTime.UtcNow;
        inv.InvitationAdminNote = null;
        inv.InvitationTransferSenderName = senderName;
        inv.InvitationTransferMtcn = mtcn;

        await _db.SaveChangesAsync();

        // 🔔 إشعار لتلفونك + إيميل إلك
        await _notifier.NotifyNewPaymentAsync(inv, $"{Request.Scheme}://{Request.Host}");
        return Ok(new { ok = true });
    }
}