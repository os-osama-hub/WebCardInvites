using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

public class AdminLoginDto
{
    [Required, MaxLength(50)]
    public string AdminUserName { get; set; } = "";

    [Required, MaxLength(100)]
    public string AdminPassword { get; set; } = "";
}

public class AdminSetupDto
{
    [Required, MaxLength(50)]
    public string AdminUserName { get; set; } = "";

    [Required, MinLength(8, ErrorMessage = "كلمة السر لازم تكون 8 أحرف على الأقل."), MaxLength(100)]
    public string AdminPassword { get; set; } = "";

    [Required, MaxLength(200)]
    public string AdminSetupKey { get; set; } = "";
}

public class AdminMeDto
{
    public string AdminUserName { get; set; } = "";
}

public class AdminAuthStatusDto
{
    public bool AdminNeedsSetup { get; set; }   // ما في ولا حساب أدمن لسا
}