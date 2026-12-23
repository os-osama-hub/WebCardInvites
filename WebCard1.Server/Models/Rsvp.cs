using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

public class Rsvp
{
    public int RsvpId { get; set; }

    public int InvitationId { get; set; }
    public Invitation Invitation { get; set; } = null!;

    [Required, MaxLength(100)]
    public string RsvpGuestName { get; set; } = "";

    public int RsvpGuestsCount { get; set; } = 1;            // من 1 لـ 20
    public bool RsvpIsAttending { get; set; } = true;
    public DateTime RsvpCreatedAt { get; set; } = DateTime.UtcNow;
}