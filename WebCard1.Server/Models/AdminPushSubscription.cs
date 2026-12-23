using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public class AdminPushSubscription
{
    public int AdminPushSubscriptionId { get; set; }

    public int AdminUserId { get; set; }
    public AdminUser AdminUser { get; set; } = null!;

    [Required, MaxLength(500)]
    public string AdminPushSubscriptionEndpoint { get; set; } = "";   // عنوان الجهاز عند أبل/جوجل

    [Required, MaxLength(200)]
    public string AdminPushSubscriptionP256dh { get; set; } = "";

    [Required, MaxLength(100)]
    public string AdminPushSubscriptionAuth { get; set; } = "";

    public DateTime AdminPushSubscriptionCreatedAt { get; set; } = DateTime.UtcNow;
}