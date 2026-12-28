using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using WebCard1.Server.Data;
using WebCard1.Server.Services;
using System.Globalization;

var builder = WebApplication.CreateBuilder(args);


// الـ Connection String: منشيل أي رموز مخفية (زي رموز اتجاه الكتابة) ممكن تنسخ بالغلط
var rawConnection = builder.Configuration.GetConnectionString("DefaultConnection") ?? "";
var connectionString = new string(rawConnection
        .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.Format && !char.IsControl(c))
        .ToArray())
    .Trim().Trim('"');

// سطر تشخيص بالسجل (بدون الباسورد): الطول + أول 6 حروف + البيئة
Console.WriteLine($"[startup] env={builder.Environment.EnvironmentName}, length={rawConnection.Length}->{connectionString.Length}, starts='{(connectionString.Length >= 6 ? connectionString[..6] : connectionString)}'");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// خدمة بناء الدعوات
builder.Services.AddScoped<InvitationRenderer>();

// الإشعارات والإيميلات
builder.Services.AddSingleton<VapidKeyStore>();
builder.Services.AddScoped<EmailService>();
builder.Services.AddScoped<NotificationService>();

// التنظيف التلقائي: انتهاء الدعوات بعد المناسبة + حذف الطلبات المتروكة
builder.Services.AddHostedService<InvitationCleanupService>();

// ===== تسجيل دخول الأدمن (Cookie) =====
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "wc_admin";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromDays(30);
        options.SlidingExpiration = true;

        options.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = 401; return Task.CompletedTask; };
        options.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = 403; return Task.CompletedTask; };
    });
builder.Services.AddAuthorization();

// ===== حماية من السبام (لكل جهاز/IP) =====
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    static string Ip(HttpContext http) => http.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    options.AddPolicy("public", http => RateLimitPartition.GetFixedWindowLimiter(Ip(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1) }));

    options.AddPolicy("preview", http => RateLimitPartition.GetFixedWindowLimiter(Ip(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1) }));

    options.AddPolicy("uploads", http => RateLimitPartition.GetFixedWindowLimiter(Ip(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(10) }));

    options.AddPolicy("login", http => RateLimitPartition.GetFixedWindowLimiter(Ip(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(5) }));
});

builder.Services.AddControllers();
builder.Services.AddOpenApi();


var app = builder.Build();
// بناء/تحديث جداول الداتابيس تلقائياً أول ما يشتغل الموقع
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

// ===== مجلدات التخزين =====
var storageRoot = Path.Combine(app.Environment.ContentRootPath, "Storage");
var templatesRoot = Path.Combine(storageRoot, "Templates");
var coversRoot = Path.Combine(storageRoot, "Covers");
var uploadsRoot = Path.Combine(storageRoot, "Uploads");
Directory.CreateDirectory(templatesRoot);
var customRoot = Path.Combine(storageRoot, "Custom");   // الدعوات الجاهزة اللي بترفعها لكل طلب
Directory.CreateDirectory(customRoot);
Directory.CreateDirectory(coversRoot);
Directory.CreateDirectory(uploadsRoot);
Directory.CreateDirectory(Path.Combine(storageRoot, "Proofs")); // خاص، مش مكشوف

// تصغير صور الغلاف الكبيرة القديمة (بالخلفية، ما بيأخّر تشغيل الموقع)
_ = Task.Run(async () =>
{
    var count = await ImageOptimizer.OptimizeFolderAsync(coversRoot, 720, 250_000);
    if (count > 0) app.Logger.LogInformation("صغّرنا {Count} صورة غلاف", count);
});

// كاش طويل للملفات (أسماءها عشوائية، فما بتتغير أبداً)
static void LongCache(StaticFileResponseContext ctx) =>
    ctx.Context.Response.Headers.CacheControl = "public,max-age=2592000,immutable";

// ===== الإنتاج: HTTPS + توحيد الرابط على webcardinvites.com (بدون www) =====
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();

    var canonicalHost = app.Configuration["App:CanonicalHost"];
    if (!string.IsNullOrWhiteSpace(canonicalHost))
    {
        app.Use(async (ctx, next) =>
        {
            var host = ctx.Request.Host.Host;
            if (host.StartsWith("www.", StringComparison.OrdinalIgnoreCase) &&
                host[4..].Equals(canonicalHost, StringComparison.OrdinalIgnoreCase))
            {
                ctx.Response.Redirect($"https://{canonicalHost}{ctx.Request.PathBase}{ctx.Request.Path}{ctx.Request.QueryString}", permanent: true);
                return;
            }
            await next();
        });
    }
}

app.UseDefaultFiles();
app.MapStaticAssets();

// صور الغلاف ← /covers/xxx.jpg
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(coversRoot),
    RequestPath = "/covers",
    OnPrepareResponse = LongCache
});

// ملفات التصاميم (CSS، صور، فيديو) ← /t/{folder}/...
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(templatesRoot),
    RequestPath = "/t",
    OnPrepareResponse = LongCache
});

// ملفات الدعوات الجاهزة ← /c/{folder}/... (كل رفعة جديدة بمجلد جديد، فالكاش الطويل آمن)
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(customRoot),
    RequestPath = "/c",
    OnPrepareResponse = LongCache
});

// ملفات الزباين (صورة القاعة، الأغنية) ← /uploads/xxx
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsRoot),
    RequestPath = "/uploads",
    OnPrepareResponse = LongCache
});

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(o => o.SwaggerEndpoint("/openapi/v1.json", "WebCard1 API"));
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("/index.html");

app.Run();