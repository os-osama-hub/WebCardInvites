using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public class AdminUser
{
    public int AdminUserId { get; set; }

    [Required, MaxLength(50)]
    public string AdminUserName { get; set; } = "";

    [Required, MaxLength(200)]
    public string AdminUserPasswordHash { get; set; } = "";   // مشفّرة، مش كلمة السر نفسها

    public DateTime AdminUserCreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? AdminUserLastLoginAt { get; set; }
}