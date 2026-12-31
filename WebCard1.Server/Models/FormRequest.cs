using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

// فورم الطلب العام: الزبون بيعبّيه وبيبعته، وبتوصلك المعلومات (زي ورقة بيرجّعها معبّاية)
// ما إله علاقة بالدعوات، إنت بتعمل الدعوة لحالك من "دعوات الزباين"
public class FormRequest
{
    public int FormRequestId { get; set; }

    // التصميم اللي اختاره (الاسم محفوظ كنص، عشان لو التصميم انحذف أو تغيّر اسمه)
    public int? FormRequestTemplateId { get; set; }

    [Required, MaxLength(100)]
    public string FormRequestTemplateName { get; set; } = "";

    // ===== الزبون =====
    [Required, MaxLength(100)]
    public string FormRequestCustomerName { get; set; } = "";

    [Required, MaxLength(20)]
    public string FormRequestCustomerPhone { get; set; } = "";

    // ===== المناسبة (ملخص من خانات التصميم، للقائمة والإشعار) =====
    [Required, MaxLength(60)]
    public string FormRequestEventType { get; set; } = "";

    [Required, MaxLength(150)]
    public string FormRequestOwnerNames { get; set; } = "";

    public DateTime FormRequestEventDate { get; set; }

    [MaxLength(10)]
    public string? FormRequestTimeFrom { get; set; }

    [MaxLength(150)]
    public string? FormRequestHallName { get; set; }

    [MaxLength(500)]
    public string? FormRequestMapUrl { get; set; }

    // خانات التصميم نفسها (زي المحرر القديم): {"GroomName":"أحمد", ...}
    [Required]
    public string FormRequestValuesJson { get; set; } = "{}";

    // ===== الإضافات والسعر =====
    public bool FormRequestRsvp { get; set; }
    public bool FormRequestWishes { get; set; }
    public decimal FormRequestTotalPrice { get; set; }       // بالدينار، وقت الإرسال

    [Required, MaxLength(10)]
    public string FormRequestPaymentMethod { get; set; } = "Cliq";   // Cliq | Transfer

    [MaxLength(2000)]
    public string? FormRequestNotes { get; set; }

    // ===== عندك =====
    public bool FormRequestIsHandled { get; set; }            // خلصته ✓
    public DateTime FormRequestCreatedAt { get; set; } = DateTime.UtcNow;
}
