using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

// المعاينة الحية بالمحرر
public class LivePreviewDto
{
    public Dictionary<string, string>? PreviewValues { get; set; }
    public DateTime? PreviewEventDate { get; set; }
    public List<string>? PreviewFeatureKeys { get; set; }
}

// إنشاء طلب جديد
public class OrderCreateDto
{
    [Range(1, int.MaxValue)]
    public int OrderTemplateId { get; set; }

    [Required, MaxLength(60)]
    public string OrderSlug { get; set; } = "";

    [Required, MaxLength(100)]
    public string OrderCustomerName { get; set; } = "";

    [Required, MaxLength(20)]
    public string OrderCustomerPhone { get; set; } = "";

    [MaxLength(150), EmailAddress]
    public string? OrderCustomerEmail { get; set; }

    [Required]
    public DateTime? OrderEventDate { get; set; }

    public Dictionary<string, string> OrderValues { get; set; } = new();
    public List<string> OrderFeatureKeys { get; set; } = new();
    public int? OrderPackageId { get; set; }

    [MaxLength(20)]
    public string? OrderRsvpWhatsApp { get; set; }

    [MaxLength(2)]
    public string? OrderCountryCode { get; set; }   // JO, SA... (فاضي = الأردن)
}

// فورم الطلب العام (الزبون بيعبّي معلوماته، وانت بتجهّز الدعوة)
public class OrderRequestDto
{
    [Range(1, int.MaxValue)]
    public int RequestTemplateId { get; set; }

    [Required, MaxLength(100)]
    public string RequestCustomerName { get; set; } = "";

    [Required, MaxLength(20)]
    public string RequestCustomerPhone { get; set; } = "";

    [Required, MaxLength(60)]
    public string RequestEventType { get; set; } = "";        // عرس، خطوبة، تخرّج...

    [Required, MaxLength(150)]
    public string RequestOwnerNames { get; set; } = "";       // أسماء أصحاب المناسبة

    [Required]
    public DateTime? RequestEventDate { get; set; }

    [MaxLength(10)]
    public string? RequestTimeFrom { get; set; }              // 19:30

    [MaxLength(150)]
    public string? RequestHallName { get; set; }

    [MaxLength(500)]
    public string? RequestMapUrl { get; set; }

    public List<string> RequestFeatureKeys { get; set; } = new();

    [MaxLength(2000)]
    public string? RequestNotes { get; set; }

    [MaxLength(10)]
    public string RequestPaymentMethod { get; set; } = "Cliq"; // Cliq | Transfer

    [MaxLength(100)]
    public string? Website { get; set; }                       // فخ للبوتات: لازم يضل فاضي
}

public class OrderRequestCreatedDto
{
    public string RequestOrderNumber { get; set; } = "";
}

// اللي بيرجع بعد إنشاء الطلب
public class OrderCreatedDto
{
    public string OrderNumber { get; set; } = "";
    public string OrderManageToken { get; set; } = "";
    public decimal OrderTotalPrice { get; set; }
    public string OrderCurrencyCode { get; set; } = "JOD";
    public decimal OrderAmountInCurrency { get; set; }
}

public class SlugCheckDto
{
    public bool SlugAvailable { get; set; }
    public string SlugReason { get; set; } = "";   // invalid | taken
}

// رفع صورة القاعة أو الأغنية
public class UploadDto
{
    [Required]
    public IFormFile UploadFile { get; set; } = null!;

    [Required, MaxLength(10)]
    public string UploadKind { get; set; } = "";   // image | audio
}

public class UploadResultDto
{
    public string UploadUrl { get; set; } = "";
}

// صفحة الطلب عند الزبون
public class OrderDetailsDto
{
    public string OrderNumber { get; set; } = "";
    public string OrderStatus { get; set; } = "";          // PendingPayment | PaymentSubmitted | Active | Rejected | Expired
    public decimal OrderTotalPrice { get; set; }
    public string OrderSlug { get; set; } = "";
    public string OrderTemplateName { get; set; } = "";
    public string? OrderCoverUrl { get; set; }
    public string OrderCustomerName { get; set; } = "";
    public DateTime OrderEventDate { get; set; }
    public string? OrderAdminNote { get; set; }             // سبب الرفض
    public string? OrderInvitationUrl { get; set; }         // بس لما تكون مفعّلة

    // العملة وطريقة الدفع
    public string OrderPaymentMethod { get; set; } = "Cliq";  // Cliq | Transfer
    public string OrderCountryCode { get; set; } = "JO";
    public string OrderCountryNameAr { get; set; } = "";
    public string OrderCurrencyCode { get; set; } = "JOD";
    public string OrderCurrencySymbol { get; set; } = "د.أ";
    public decimal OrderAmountInCurrency { get; set; }
    public string? OrderTransferSenderName { get; set; }
    public string? OrderTransferMtcn { get; set; }

    // معلومات الدفع من الإعدادات
    public string PaymentCliqAlias { get; set; } = "";
    public string PaymentCliqReceiverName { get; set; } = "";
    public string PaymentBusinessWhatsApp { get; set; } = "";
    public int PaymentDeliveryHours { get; set; } = 12;
    public string PaymentTransferReceiverName { get; set; } = "";
    public string PaymentTransferReceiverCity { get; set; } = "";
    public string PaymentTransferReceiverPhone { get; set; } = "";
}

// رفع صورة الوصل
public class PaymentProofDto
{
    [Required]
    public IFormFile PaymentProofFile { get; set; } = null!;

    // للحوالات بس
    [MaxLength(100)]
    public string? PaymentSenderName { get; set; }

    [MaxLength(20)]
    public string? PaymentMtcn { get; set; }
}