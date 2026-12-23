using System.Text.Json;
using WebPush;

namespace WebCard1.Server.Services;

// مفاتيح VAPID: بتنعمل مرة وحدة وبتنحفظ بـ Storage/Keys/vapid.json
public class VapidKeyStore
{
    private readonly string _path;
    private readonly object _lock = new();
    private VapidKeys? _keys;

    private record VapidKeys(string PublicKey, string PrivateKey);

    public VapidKeyStore(IWebHostEnvironment env)
    {
        _path = Path.Combine(env.ContentRootPath, "Storage", "Keys", "vapid.json");
    }

    public (string PublicKey, string PrivateKey) Get()
    {
        lock (_lock)
        {
            if (_keys == null && File.Exists(_path))
                _keys = JsonSerializer.Deserialize<VapidKeys>(File.ReadAllText(_path));

            if (_keys == null)
            {
                var generated = VapidHelper.GenerateVapidKeys();
                _keys = new VapidKeys(generated.PublicKey, generated.PrivateKey);
                Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
                File.WriteAllText(_path, JsonSerializer.Serialize(_keys));
            }

            return (_keys.PublicKey, _keys.PrivateKey);
        }
    }
}