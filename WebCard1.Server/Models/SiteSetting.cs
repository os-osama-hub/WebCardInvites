using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public class SiteSetting
{
    [MaxLength(50)]
    public string SiteSettingKey { get; set; } = "";        // CliqAlias, DeliveryHours...

    [MaxLength(500)]
    public string SiteSettingValue { get; set; } = "";

    [Required, MaxLength(100)]
    public string SiteSettingLabelAr { get; set; } = "";    // الاسم اللي بيظهر بلوحة الأدمن

    public bool SiteSettingIsPublic { get; set; }           // بيظهر للزبون؟ (الإيميل مثلاً لا)
}