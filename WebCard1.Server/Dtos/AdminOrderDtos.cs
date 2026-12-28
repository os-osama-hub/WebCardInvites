using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

// سطر بقائمة الطلبات
public class AdminOrderListDto
{
    public int OrderId { get; set; }
    public string OrderNumber { get; set; } = "";
    public string OrderStatus { get; set; } = "";
    public string OrderCustomerName { get; set; } = "";
    public string OrderCustomerPhone { get; set; } = "";
    public string OrderSlug { get; set; } = "";
    public string OrderTemplateName { get; set; } = "";
    public decimal OrderTotalPrice { get; set; }
    public DateTime OrderEventDate { get; set; }
    public DateTime OrderCreatedAt { get; set; }
    public DateTime? OrderPaymentSubmittedAt { get; set; }

    public string OrderPaymentMethod { get; set; } = "Cliq";
    public string OrderCountryCode { get; set; } = "JO";
    public string OrderCurrencyCode { get; set; } = "JOD";
    public string OrderCurrencySymbol { get; set; } = "د.أ";
    public decimal OrderAmountInCurrency { get; set; }
}

// صفحة الطلب كاملة
public class AdminOrderDetailsDto : AdminOrderListDto
{
    public string? OrderCustomerEmail { get; set; }
    public Dictionary<string, string> OrderValues { get; set; } = new();
    public List<string> OrderFeatureKeys { get; set; } = new();
    public List<string> OrderFeatureNames { get; set; } = new();
    public string? OrderPackageName { get; set; }
    public string? OrderRsvpWhatsApp { get; set; }
    public string OrderManageToken { get; set; } = "";
    public bool OrderHasProof { get; set; }
    public string? OrderAdminNote { get; set; }
    public DateTime? OrderActivatedAt { get; set; }

    public string OrderCountryNameAr { get; set; } = "";
    public decimal OrderRateUsed { get; set; }
    public string? OrderTransferSenderName { get; set; }
    public string? OrderTransferMtcn { get; set; }

    // للتعديل
    public int OrderTemplateId { get; set; }
    public List<string> OrderTemplateFields { get; set; } = new();
    public List<FeatureDto> OrderAvailableFeatures { get; set; } = new();
    public DateTime? OrderUpdatedAt { get; set; }

    // فورم الطلب + الدعوة الجاهزة
    public string? OrderCustomerNotes { get; set; }
    public bool OrderHasCustom { get; set; }
    public string? OrderCustomUrl { get; set; }                // /c/{folder}/ (للتأكد)
    public DateTime? OrderCustomUploadedAt { get; set; }
}

// رفع ملف الدعوة الجاهزة (zip)
public class AdminCustomUploadDto
{
    [Required]
    public IFormFile CustomZip { get; set; } = null!;
}

// تعديل بيانات الدعوة من الأدمن (السعر ما بيتغير)
public class AdminOrderUpdateDto
{
    [Required, MaxLength(60)]
    public string OrderSlug { get; set; } = "";

    [Required, MaxLength(100)]
    public string OrderCustomerName { get; set; } = "";

    [Required, MaxLength(20)]
    public string OrderCustomerPhone { get; set; } = "";

    [Required]
    public DateTime? OrderEventDate { get; set; }

    public Dictionary<string, string> OrderValues { get; set; } = new();
    public List<string> OrderFeatureKeys { get; set; } = new();

    [MaxLength(20)]
    public string? OrderRsvpWhatsApp { get; set; }
}

public class AdminRejectDto
{
    [MaxLength(300)]
    public string? AdminRejectNote { get; set; }
}