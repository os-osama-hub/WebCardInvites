using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Models;

// أقسام التصاميم (عرس، خطوبة، تخرج...) اللي بتديرها من الأدمن
public class Category
{
    public int CategoryId { get; set; }

    [Required, MaxLength(50)]
    public string CategoryName { get; set; } = "";

    public int CategorySortOrder { get; set; }               // ترتيب العرض (الأصغر أول)
    public bool CategoryIsVisible { get; set; } = true;      // مخفي = ما بيطلع للزبون هو وتصاميمه
    public DateTime CategoryCreatedAt { get; set; } = DateTime.UtcNow;

    public List<Template> Templates { get; set; } = new();
}
