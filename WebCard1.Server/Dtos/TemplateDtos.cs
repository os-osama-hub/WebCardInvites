using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

// اللي بتبعته لما ترفع تصميم
public class TemplateCreateDto
{
    [Required, MaxLength(100)]
    public string TemplateName { get; set; } = "";

    [Range(1, int.MaxValue, ErrorMessage = "اختار القسم.")]
    public int TemplateCategoryId { get; set; }

    [Range(0, 1000)]
    public decimal TemplateBasePrice { get; set; } = 12;

    [Required]
    public IFormFile TemplateZip { get; set; } = null!;

    [Required]
    public IFormFile TemplateCoverImage { get; set; } = null!;
}

// استبدال ملف التصميم و/أو صورة الغلاف (قبل أول طلب)
public class TemplateReplaceFilesDto
{
    public IFormFile? TemplateZip { get; set; }
    public IFormFile? TemplateCoverImage { get; set; }
}

// اللي بيرجع للوحة الأدمن
public class TemplateDto
{
    public int TemplateId { get; set; }
    public string TemplateName { get; set; } = "";
    public string TemplateCategory { get; set; } = "";
    public int? TemplateCategoryId { get; set; }
    public decimal TemplateBasePrice { get; set; }
    public string? TemplatePreviewImageUrl { get; set; }
    public bool TemplateIsActive { get; set; }
    public DateTime TemplateCreatedAt { get; set; }
    public List<string> TemplateFields { get; set; } = new();        // الفراغات اللي لقاها
    public List<string> TemplateFeatureKeys { get; set; } = new();   // الميزات اللي لقاها
    public List<string> TemplateWarnings { get; set; } = new();      // ملاحظات (ميزة مش معروفة مثلاً)
    public bool TemplateIsLocked { get; set; }                       // عليه طلبات؟ (ما بينفع نستبدل ملفاته)
                                                                     // تعديل اسم/فئة/سعر تصميم
    public class TemplateUpdateDto
    {
        [Required, MaxLength(100)]
        public string TemplateName { get; set; } = "";

        [Range(1, int.MaxValue, ErrorMessage = "اختار القسم.")]
        public int TemplateCategoryId { get; set; }

        [Range(0, 1000)]
        public decimal TemplateBasePrice { get; set; }
    }
}