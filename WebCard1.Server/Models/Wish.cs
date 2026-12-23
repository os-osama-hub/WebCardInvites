using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public class Wish
{
    public int WishId { get; set; }

    public int InvitationId { get; set; }
    public Invitation Invitation { get; set; } = null!;

    [Required, MaxLength(100)]
    public string WishGuestName { get; set; } = "";

    [Required, MaxLength(500)]
    public string WishMessage { get; set; } = "";

    public bool WishIsVisible { get; set; } = true;         // الزبون بيقدر يخفي تهنئة
    public DateTime WishCreatedAt { get; set; } = DateTime.UtcNow;
}