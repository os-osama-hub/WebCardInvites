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

    public OrderStatusController(AppDbContext db) => _db = db;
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
}
