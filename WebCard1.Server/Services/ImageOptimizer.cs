using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Png;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;

namespace WebCard1.Server.Services;

// تصغير الصور الكبيرة (بنفس الاسم والصيغة، عشان الروابط ما تخرب)
public static class ImageOptimizer
{
    private static readonly HashSet<string> ImageExt = new() { ".jpg", ".jpeg", ".png", ".webp" };

    // بيرجع true إذا الصورة صغرت فعلاً
    public static async Task<bool> OptimizeFileAsync(string path, int maxWidth)
    {
        var temp = path + ".tmp";
        try
        {
            var ext = Path.GetExtension(path).ToLowerInvariant();
            if (!ImageExt.Contains(ext) || !File.Exists(path)) return false;

            var before = new FileInfo(path).Length;

            using (var image = await Image.LoadAsync(path))
            {
                image.Mutate(x => x.AutoOrient()); // صور التلفون المقلوبة
                if (image.Width > maxWidth)
                    image.Mutate(x => x.Resize(maxWidth, 0)); // 0 = الطول بيتحسب لحاله

                await using var fs = File.Create(temp);
                switch (ext)
                {
                    case ".png":
                        await image.SaveAsPngAsync(fs, new PngEncoder { CompressionLevel = PngCompressionLevel.BestCompression });
                        break;
                    case ".webp":
                        await image.SaveAsWebpAsync(fs, new WebpEncoder { Quality = 80 });
                        break;
                    default:
                        await image.SaveAsJpegAsync(fs, new JpegEncoder { Quality = 82 });
                        break;
                }
            }

            // منبدّل بس إذا صارت أصغر
            if (new FileInfo(temp).Length < before)
            {
                File.Move(temp, path, overwrite: true);
                return true;
            }

            File.Delete(temp);
            return false;
        }
        catch
        {
            try { if (File.Exists(temp)) File.Delete(temp); } catch { }
            return false;
        }
    }

    // بيمر على مجلد كامل وبيصغّر الصور الكبيرة بس
    public static async Task<int> OptimizeFolderAsync(string folder, int maxWidth, long minBytes)
    {
        if (!Directory.Exists(folder)) return 0;

        var count = 0;
        foreach (var file in Directory.EnumerateFiles(folder))
        {
            if (!ImageExt.Contains(Path.GetExtension(file).ToLowerInvariant())) continue;
            if (new FileInfo(file).Length < minBytes) continue;
            if (await OptimizeFileAsync(file, maxWidth)) count++;
        }
        return count;
    }
}