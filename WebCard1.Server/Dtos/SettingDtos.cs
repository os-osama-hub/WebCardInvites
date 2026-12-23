using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

public class SettingDto
{
    public string SiteSettingKey { get; set; } = "";
    public string SiteSettingLabelAr { get; set; } = "";
    public string SiteSettingValue { get; set; } = "";
    public bool SiteSettingIsPublic { get; set; }
}

public class SettingUpdateDto
{
    [MaxLength(500)]
    public string SiteSettingValue { get; set; } = "";
}