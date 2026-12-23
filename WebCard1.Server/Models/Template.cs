using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public class Template
{
    public int TemplateId { get; set; }

    [Required, MaxLength(100)]
    public string TemplateName { get; set; } = "";

    [Required, MaxLength(50)]
    public string TemplateCategory { get; set; } = "";       // اسم القسم (نسخة للعرض، الأساس CategoryId)

    public int? CategoryId { get; set; }                     // القسم من جدول الأقسام
    public Category? Category { get; set; }

    public decimal TemplateBasePrice { get; set; } = 12;

    [Required, MaxLength(64)]
    public string TemplateFolderName { get; set; } = "";     // مجلد ملفات التصميم على السيرفر (Guid)

    [MaxLength(300)]
    public string? TemplatePreviewImageUrl { get; set; }     // صورة الغلاف بالكتالوج

    public string TemplateFieldsJson { get; set; } = "[]";   // الفراغات {{...}} اللي لقاها السيستم بالقالب
    public bool TemplateIsActive { get; set; } = true;       // بدل الحذف
    public DateTime TemplateCreatedAt { get; set; } = DateTime.UtcNow;

    public List<Feature> Features { get; set; } = new();
    public List<Invitation> Invitations { get; set; } = new();
}