using System.ComponentModel.DataAnnotations;

namespace WebCard1.Server.Dtos;

// القسم للزبون (بس الظاهرة اللي فيها تصاميم)
public class CategoryDto
{
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = "";
}

// القسم للأدمن
public class AdminCategoryDto
{
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = "";
    public int CategorySortOrder { get; set; }
    public bool CategoryIsVisible { get; set; }
    public int CategoryTemplatesCount { get; set; }         // كل التصاميم
    public int CategoryActiveTemplatesCount { get; set; }   // الشغالة (إذا صفر بيختفي عن الزبون)
}

// إضافة أو تعديل اسم قسم
public class CategorySaveDto
{
    [Required(ErrorMessage = "اكتب اسم القسم."), MaxLength(50, ErrorMessage = "الاسم طويل.")]
    public string CategoryName { get; set; } = "";
}
