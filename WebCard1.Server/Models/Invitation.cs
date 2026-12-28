using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public enum InvitationStatus
{
    PendingPayment,    // انعمل الطلب، لسا ما رفع إشعار
    PaymentSubmitted,  // رفع إشعار الدفع، بانتظار تأكيدك
    Active,            // أكّدت الدفع، الدعوة شغالة
    Rejected,          // رفضت (التحويل ما وصل مثلاً)
    Expired,            // منتهية
    Suspended
}

public enum PaymentMethod
{
    Cliq,      // داخل الأردن
    Transfer   // حوالة مالية من برا الأردن (ويسترن يونيون وغيرها)
}

public class Invitation
{
    public int InvitationId { get; set; }

    [Required, MaxLength(60)]
    public string InvitationSlug { get; set; } = "";                 // ahmad-sara ← بالرابط

    [Required, MaxLength(32)]
    public string InvitationManageToken { get; set; } = Guid.NewGuid().ToString("N"); // رابط إدارة الزبون

    [Required, MaxLength(12)]
    public string InvitationOrderNumber { get; set; } = "";          // رقم طلب داخلي (WC-48213)

    public int TemplateId { get; set; }
    public Template Template { get; set; } = null!;

    // ===== بيانات الزبون =====
    [Required, MaxLength(100)]
    public string InvitationCustomerName { get; set; } = "";

    [Required, MaxLength(20)]
    public string InvitationCustomerPhone { get; set; } = "";        // واتساب

    [MaxLength(150), EmailAddress]
    public string? InvitationCustomerEmail { get; set; }             // اختياري

    // ===== محتوى الدعوة =====
    public string InvitationFieldValuesJson { get; set; } = "{}";    // قيم الفراغات: {"GroomName":"أحمد", ...}
    public DateTime InvitationEventDate { get; set; }

    [MaxLength(20)]
    public string? InvitationRsvpWhatsAppNumber { get; set; }        // قديم: انلغى واتساب الحضور
    public bool InvitationWishesHidden { get; set; }                 // التهاني بتوصل للزبون بس وما بتبين على الدعوة

    // ===== السعر والدفع =====
    public decimal InvitationTotalPrice { get; set; }                // بالدينار، محفوظ وقت الطلب
    public int? PackageId { get; set; }
    public Package? Package { get; set; }

    public PaymentMethod InvitationPaymentMethod { get; set; } = PaymentMethod.Cliq;

    [Required, MaxLength(2)]
    public string InvitationCountryCode { get; set; } = "JO";        // دولة الزبون

    [Required, MaxLength(3)]
    public string InvitationCurrencyCode { get; set; } = "JOD";      // العملة اللي بيدفع فيها

    public decimal InvitationAmountInCurrency { get; set; }          // المبلغ بعملته (بعد التقريب)
    public decimal InvitationRateUsed { get; set; } = 1;             // سعر الصرف وقت الطلب

    [MaxLength(100)]
    public string? InvitationTransferSenderName { get; set; }        // اسم مرسل الحوالة

    [MaxLength(20)]
    public string? InvitationTransferMtcn { get; set; }              // رقم الحوالة

    public InvitationStatus InvitationStatus { get; set; } = InvitationStatus.PendingPayment;

    [MaxLength(300)]
    public string? InvitationPaymentProofUrl { get; set; }           // صورة الإيصال (اسم الملف)

    [MaxLength(300)]
    public string? InvitationAdminNote { get; set; }                 // سبب الرفض مثلاً

    // ===== فورم الطلب + الدعوة الجاهزة =====
    [MaxLength(2000)]
    public string? InvitationCustomerNotes { get; set; }             // ملاحظات الزبون الخاصة من فورم الطلب

    [MaxLength(64)]
    public string? InvitationCustomFolder { get; set; }              // مجلد الدعوة الجاهزة (Storage/Custom/...)، فاضي = التصميم العادي

    public DateTime? InvitationCustomUploadedAt { get; set; }        // آخر مرة انرفعت فيها الدعوة الجاهزة

    // ===== التواريخ =====
    public DateTime InvitationCreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? InvitationPaymentSubmittedAt { get; set; }      // وقت رفع الإشعار (منه بنحسب الـ 12 ساعة)
    public DateTime? InvitationActivatedAt { get; set; }             // وقت التفعيل
    public DateTime? InvitationUpdatedAt { get; set; }               // آخر تعديل من الأدمن

    public List<Feature> Features { get; set; } = new();
    public List<Rsvp> Rsvps { get; set; } = new();
    public List<Wish> Wishes { get; set; } = new();
}