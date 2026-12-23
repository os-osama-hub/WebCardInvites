using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public enum FeatureType
{
    Note,    // ملاحظة مجانية (أطفال، تصوير)
    AddOn    // إضافة مدفوعة
}

public class Feature
{
    public int FeatureId { get; set; }

    [Required, MaxLength(50)]
    public string FeatureKey { get; set; } = "";             // نفس اللي بـ data-feature بالقالب

    [Required, MaxLength(100)]
    public string FeatureNameAr { get; set; } = "";

    [MaxLength(200)]
    public string? FeatureDisplayText { get; set; }          // النص اللي بيظهر بالدعوة (للملاحظات)

    public FeatureType FeatureType { get; set; }
    public decimal FeaturePrice { get; set; }

    [MaxLength(50)]
    public string? FeatureRequiresKey { get; set; }          // rsvp_link ما بتشتغل إلا مع rsvp

    public int FeatureSortOrder { get; set; }
    public bool FeatureIsActive { get; set; } = true;        // بدل الحذف

    public List<Template> Templates { get; set; } = new();
    public List<Invitation> Invitations { get; set; } = new();
    public List<Package> Packages { get; set; } = new();
}