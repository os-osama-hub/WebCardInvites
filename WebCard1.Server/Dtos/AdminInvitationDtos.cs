using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

// سطر بقائمة دعوات الزباين
public class AdminInvitationListDto
{
    public int InvitationId { get; set; }
    public string InvitationOrderNumber { get; set; } = "";
    public string InvitationStatus { get; set; } = "";
    public string InvitationCustomerName { get; set; } = "";
    public string InvitationCustomerPhone { get; set; } = "";
    public string InvitationSlug { get; set; } = "";
    public int InvitationTemplateId { get; set; }
    public string InvitationTemplateName { get; set; } = "";
    public decimal InvitationTotalPrice { get; set; }
    public DateTime InvitationEventDate { get; set; }
    public DateTime InvitationCreatedAt { get; set; }
    public bool InvitationRsvp { get; set; }
    public bool InvitationWishes { get; set; }
    public bool InvitationHasFile { get; set; }                 // في ملف جاهز مرفوع
}

// صفحة الدعوة الوحدة
public class AdminInvitationDetailsDto : AdminInvitationListDto
{
    public string InvitationManageToken { get; set; } = "";     // رابط صفحة الزبون (الحضور والتهاني)
    public DateTime? InvitationFileUploadedAt { get; set; }
    public DateTime? InvitationActivatedAt { get; set; }
    public int InvitationRsvpCount { get; set; }
    public int InvitationWishesCount { get; set; }
}

// دعوة جديدة (multipart: البيانات + ملف zip)
public class AdminInvitationCreateDto : AdminInvitationUpdateDto
{
    [Required]
    public IFormFile InvitationZip { get; set; } = null!;
}

// تعديل بيانات الدعوة (بدون الملف)
public class AdminInvitationUpdateDto
{
    [Range(1, int.MaxValue)]
    public int InvitationTemplateId { get; set; }

    [Required, MaxLength(100)]
    public string InvitationCustomerName { get; set; } = "";

    [Required, MaxLength(20)]
    public string InvitationCustomerPhone { get; set; } = "";

    [Required, MaxLength(60)]
    public string InvitationSlug { get; set; } = "";

    [Required]
    public DateTime? InvitationEventDate { get; set; }

    public bool InvitationRsvp { get; set; }
    public bool InvitationWishes { get; set; }
}

// استبدال ملف الدعوة
public class AdminInvitationFileDto
{
    [Required]
    public IFormFile InvitationZip { get; set; } = null!;
}
