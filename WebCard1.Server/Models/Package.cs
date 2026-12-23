using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public class Package
{
    public int PackageId { get; set; }

    [Required, MaxLength(100)]
    public string PackageNameAr { get; set; } = "";

    [MaxLength(300)]
    public string? PackageDescription { get; set; }

    public decimal PackagePrice { get; set; }                // السعر الحقيقي
    public decimal? PackageOldPrice { get; set; }            // السعر المشطوب (اختياري، للعرض بس)
    public bool PackageIsActive { get; set; } = true;

    public List<Feature> Features { get; set; } = new();
}