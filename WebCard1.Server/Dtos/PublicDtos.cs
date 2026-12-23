using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace WebCard1.Server.Dtos;

// تأكيد حضور من الضيف
public class RsvpCreateDto
{
    [Required, MaxLength(100)]
    [JsonPropertyName("name")]
    public string RsvpGuestName { get; set; } = "";

    [JsonPropertyName("isAttending")]
    public bool RsvpIsAttending { get; set; } = true;

    [Range(1, 20)]
    [JsonPropertyName("guestsCount")]
    public int RsvpGuestsCount { get; set; } = 1;

    [MaxLength(500)]
    [JsonPropertyName("wish")]
    public string? RsvpWish { get; set; }

    [JsonPropertyName("website")]
    public string? RsvpWebsite { get; set; }   // فخ للبوتات: الإنسان ما بيشوفه
}

// تهنئة لحالها
public class WishCreateDto
{
    [Required, MaxLength(100)]
    [JsonPropertyName("name")]
    public string WishGuestName { get; set; } = "";

    [Required, MaxLength(500)]
    [JsonPropertyName("message")]
    public string WishMessage { get; set; } = "";

    [JsonPropertyName("website")]
    public string? WishWebsite { get; set; }   // فخ للبوتات
}

// التهاني اللي بتظهر بالدعوة
public class WishPublicDto
{
    [JsonPropertyName("name")]
    public string WishGuestName { get; set; } = "";

    [JsonPropertyName("message")]
    public string WishMessage { get; set; } = "";

    [JsonPropertyName("createdAt")]
    public DateTime WishCreatedAt { get; set; }
}