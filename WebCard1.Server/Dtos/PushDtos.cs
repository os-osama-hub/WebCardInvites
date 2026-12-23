using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

public class PushSubscribeDto
{
    [Required, MaxLength(500)]
    public string PushEndpoint { get; set; } = "";

    [Required, MaxLength(200)]
    public string PushP256dh { get; set; } = "";

    [Required, MaxLength(100)]
    public string PushAuth { get; set; } = "";
}

public class PushKeyDto
{
    public string PushPublicKey { get; set; } = "";
}

public class PushTestResultDto
{
    public int PushSentCount { get; set; }
}