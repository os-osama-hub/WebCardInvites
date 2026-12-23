namespace WebCard1.Server.Services;

public static class FileChecks
{
    public static readonly HashSet<string> ImageExt = new() { ".jpg", ".jpeg", ".png", ".webp" };

    // بيقرأ أول 12 بايت من الملف ويتأكد إنها فعلاً صورة
    public static async Task<bool> IsRealImageAsync(IFormFile file)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var h = new byte[12];
        await using (var s = file.OpenReadStream())
            await s.ReadAsync(h);

        return ext switch
        {
            ".jpg" or ".jpeg" => h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF,
            ".png" => h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47,
            ".webp" => h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                    && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P',
            _ => false
        };
    }
}