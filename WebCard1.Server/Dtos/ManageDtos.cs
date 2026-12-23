namespace WebCard1.Server.Dtos;

public class RsvpItemDto
{
    public int RsvpId { get; set; }
    public string RsvpGuestName { get; set; } = "";
    public int RsvpGuestsCount { get; set; }
    public bool RsvpIsAttending { get; set; }
    public DateTime RsvpCreatedAt { get; set; }
}

public class RsvpListDto
{
    public int RsvpTotalGuests { get; set; }       // مجموع الأشخاص اللي جايين
    public int RsvpAttendingCount { get; set; }    // كم رد "نعم"
    public int RsvpDeclinedCount { get; set; }     // كم رد "أعتذر"
    public List<RsvpItemDto> Rsvps { get; set; } = new();
}

// إعداد عرض التهاني على الدعوة
public class WishSettingsDto
{
    public bool InvitationWishesHidden { get; set; }
}

public class WishManageDto
{
    public int WishId { get; set; }
    public string WishGuestName { get; set; } = "";
    public string WishMessage { get; set; } = "";
    public bool WishIsVisible { get; set; }
    public DateTime WishCreatedAt { get; set; }
}