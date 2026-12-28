using Microsoft.EntityFrameworkCore;
using WebCard1.Server.Models;

namespace WebCard1.Server.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Template> Templates => Set<Template>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Feature> Features => Set<Feature>();
    public DbSet<Package> Packages => Set<Package>();
    public DbSet<Invitation> Invitations => Set<Invitation>();
    public DbSet<FormRequest> FormRequests => Set<FormRequest>();
    public DbSet<Rsvp> Rsvps => Set<Rsvp>();
    public DbSet<Wish> Wishes => Set<Wish>();
    public DbSet<SiteSetting> SiteSettings => Set<SiteSetting>();
    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();
    public DbSet<AdminPushSubscription> AdminPushSubscriptions => Set<AdminPushSubscription>();
    public DbSet<Currency> Currencies { get; set; }

    protected override void OnModelCreating(ModelBuilder mb)
    {
        // ========== Category ==========
        mb.Entity<Category>(e =>
        {
            e.HasKey(c => c.CategoryId);
            e.HasIndex(c => c.CategoryName).IsUnique();
        });

        // ========== Template ==========
        mb.Entity<Template>(e =>
        {
            e.HasOne(t => t.Category)
             .WithMany(c => c.Templates)
             .HasForeignKey(t => t.CategoryId)
             .OnDelete(DeleteBehavior.Restrict);   // ما بينحذف قسم فيه تصاميم

            e.HasKey(t => t.TemplateId);
            e.HasIndex(t => t.TemplateFolderName).IsUnique();
            e.HasIndex(t => t.TemplateName).IsUnique();
            e.Property(t => t.TemplateBasePrice).HasPrecision(10, 2);
            e.ToTable(t => t.HasCheckConstraint("CK_Template_BasePrice", "[TemplateBasePrice] >= 0"));

        });

        // ========== Feature ==========
        mb.Entity<Feature>(e =>
        {
            e.HasKey(f => f.FeatureId);
            e.HasIndex(f => f.FeatureKey).IsUnique();
            e.Property(f => f.FeaturePrice).HasPrecision(10, 2);
            e.ToTable(t => t.HasCheckConstraint("CK_Feature_Price", "[FeaturePrice] >= 0"));
        });

        // ========== Package ==========
        mb.Entity<Package>(e =>
        {
            e.HasKey(p => p.PackageId);
            e.HasIndex(p => p.PackageNameAr).IsUnique();
            e.Property(p => p.PackagePrice).HasPrecision(10, 2);
            e.Property(p => p.PackageOldPrice).HasPrecision(10, 2);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Package_Price", "[PackagePrice] >= 0");
                t.HasCheckConstraint("CK_Package_OldPrice", "[PackageOldPrice] IS NULL OR [PackageOldPrice] > [PackagePrice]");
            });
        });

        // ========== Invitation ==========
        mb.Entity<Invitation>(e =>
        {
            e.HasKey(i => i.InvitationId);
            e.HasIndex(i => i.InvitationSlug).IsUnique();
            e.HasIndex(i => i.InvitationManageToken).IsUnique();
            e.HasIndex(i => i.InvitationOrderNumber).IsUnique();
            e.HasIndex(i => i.InvitationStatus);                 // لتسريع فلترة الطلبات بلوحة الأدمن
            e.Property(i => i.InvitationTotalPrice).HasPrecision(10, 2);
            e.ToTable(t => t.HasCheckConstraint("CK_Invitation_TotalPrice", "[InvitationTotalPrice] >= 0"));

            // العملة والدفع (القيم الافتراضية للطلبات القديمة: الأردن، دينار، CliQ)
            e.Property(i => i.InvitationAmountInCurrency).HasPrecision(18, 2);
            e.Property(i => i.InvitationRateUsed).HasPrecision(18, 4).HasDefaultValue(1m);
            e.Property(i => i.InvitationCountryCode).HasDefaultValue("JO");
            e.Property(i => i.InvitationCurrencyCode).HasDefaultValue("JOD");

            // ما بتقدر تحذف تصميم عليه دعوات
            e.HasOne(i => i.Template)
             .WithMany(t => t.Invitations)
             .HasForeignKey(i => i.TemplateId)
             .OnDelete(DeleteBehavior.Restrict);

            // إذا انحذفت الباقة، الدعوة بتضل
            e.HasOne(i => i.Package)
             .WithMany()
             .HasForeignKey(i => i.PackageId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        // ========== FormRequest (فورم الطلب العام) ==========
        mb.Entity<FormRequest>(e =>
        {
            e.HasKey(r => r.FormRequestId);
            e.HasIndex(r => r.FormRequestCreatedAt);
            e.Property(r => r.FormRequestTotalPrice).HasPrecision(10, 2);
        });

        // ========== Rsvp ==========
        mb.Entity<Rsvp>(e =>
        {
            e.HasKey(r => r.RsvpId);
            e.HasOne(r => r.Invitation)
             .WithMany(i => i.Rsvps)
             .HasForeignKey(r => r.InvitationId)
             .OnDelete(DeleteBehavior.Cascade);
            e.ToTable(t => t.HasCheckConstraint("CK_Rsvp_GuestsCount", "[RsvpGuestsCount] BETWEEN 1 AND 20"));
        });

        // ========== Wish ==========
        mb.Entity<Wish>(e =>
        {
            e.HasKey(w => w.WishId);
            e.HasOne(w => w.Invitation)
             .WithMany(i => i.Wishes)
             .HasForeignKey(w => w.InvitationId)
             .OnDelete(DeleteBehavior.Cascade);
            e.ToTable(t => t.HasCheckConstraint("CK_Wish_Message", "LEN([WishMessage]) > 0"));
        });

        // ========== البيانات الأساسية ==========

        // الميزات
        mb.Entity<Feature>().HasData(
            new Feature { FeatureId = 1, FeatureKey = "no_kids", FeatureNameAr = "عدم اصطحاب الأطفال", FeatureDisplayText = "نعتذر عن استقبال الأطفال", FeatureType = FeatureType.Note, FeaturePrice = 0, FeatureSortOrder = 1 },
            new Feature { FeatureId = 2, FeatureKey = "no_photos", FeatureNameAr = "عدم التصوير", FeatureDisplayText = "يُرجى عدم التصوير", FeatureType = FeatureType.Note, FeaturePrice = 0, FeatureSortOrder = 2 },
            new Feature { FeatureId = 3, FeatureKey = "rsvp", FeatureNameAr = "تأكيد الحضور", FeatureType = FeatureType.AddOn, FeaturePrice = 3, FeatureSortOrder = 3 },
            new Feature { FeatureId = 4, FeatureKey = "rsvp_link", FeatureNameAr = "رابط قائمة الحضور", FeatureRequiresKey = "rsvp", FeatureType = FeatureType.AddOn, FeaturePrice = 2, FeatureSortOrder = 4, FeatureIsActive = false },
            // انلغى: صار جزء من تأكيد الحضور,
            new Feature { FeatureId = 5, FeatureKey = "wishes", FeatureNameAr = "تهاني الضيوف", FeatureType = FeatureType.AddOn, FeaturePrice = 2, FeatureSortOrder = 5 }
        );

        // الباقة المميزة
        mb.Entity<Package>().HasData(
            new Package { PackageId = 1, PackageNameAr = "الباقة المميزة", PackageDescription = "تأكيد الحضور مع قائمة مباشرة + التهاني", PackagePrice = 17, PackageOldPrice = 25 }
        );

        // ربط الباقة بميزاتها (تأكيد الحضور + التهاني)
        mb.Entity<Package>()
            .HasMany(p => p.Features)
            .WithMany(f => f.Packages)
            .UsingEntity(j => j.HasData(
                new { PackagesPackageId = 1, FeaturesFeatureId = 3 },
                new { PackagesPackageId = 1, FeaturesFeatureId = 5 }
            ));
        // ========== SiteSetting ==========
        mb.Entity<SiteSetting>(e =>
        {
            e.HasKey(s => s.SiteSettingKey);
        });
        // الإعدادات (القيم بتعبيها من لوحة الأدمن)
        mb.Entity<SiteSetting>().HasData(
            new SiteSetting { SiteSettingKey = "CliqAlias", SiteSettingLabelAr = "اسم CliQ (Alias) أو الرقم", SiteSettingValue = "", SiteSettingIsPublic = true },
            new SiteSetting { SiteSettingKey = "CliqReceiverName", SiteSettingLabelAr = "اسم المستلم بـ CliQ", SiteSettingValue = "", SiteSettingIsPublic = true },
            new SiteSetting { SiteSettingKey = "BusinessWhatsApp", SiteSettingLabelAr = "رقم واتساب web_card1", SiteSettingValue = "", SiteSettingIsPublic = true },
            new SiteSetting { SiteSettingKey = "DeliveryHours", SiteSettingLabelAr = "مدة تسليم الدعوة (بالساعات)", SiteSettingValue = "12", SiteSettingIsPublic = true },
            new SiteSetting { SiteSettingKey = "AdminEmail", SiteSettingLabelAr = "إيميلك لإشعارات الطلبات", SiteSettingValue = "", SiteSettingIsPublic = false },

            // التنظيف التلقائي
            new SiteSetting { SiteSettingKey = "ExpireAfterDays", SiteSettingLabelAr = "الدعوة بتنتهي بعد المناسبة بكم يوم", SiteSettingValue = "30", SiteSettingIsPublic = false },
            new SiteSetting { SiteSettingKey = "DeleteUnpaidAfterDays", SiteSettingLabelAr = "حذف الطلبات بدون إيصال بعد كم يوم", SiteSettingValue = "15", SiteSettingIsPublic = false },

            // الحوالات من برا الأردن
            new SiteSetting { SiteSettingKey = "TransferReceiverName", SiteSettingLabelAr = "اسم مستلم الحوالات (بالإنجليزي زي الهوية بالزبط)", SiteSettingValue = "", SiteSettingIsPublic = true },
            new SiteSetting { SiteSettingKey = "TransferReceiverCity", SiteSettingLabelAr = "مدينة استلام الحوالات", SiteSettingValue = "Amman", SiteSettingIsPublic = true },
            new SiteSetting { SiteSettingKey = "TransferReceiverPhone", SiteSettingLabelAr = "رقم تلفون مستلم الحوالات (اختياري)", SiteSettingValue = "", SiteSettingIsPublic = true }
        );
        // ========== AdminUser ==========
        mb.Entity<AdminUser>(e =>
        {
            e.HasKey(a => a.AdminUserId);
            e.HasIndex(a => a.AdminUserName).IsUnique();
        });

        // ========== AdminPushSubscription ==========
        mb.Entity<AdminPushSubscription>(e =>
        {
            e.HasKey(p => p.AdminPushSubscriptionId);
            e.HasIndex(p => p.AdminPushSubscriptionEndpoint).IsUnique();
            e.HasOne(p => p.AdminUser)
             .WithMany()
             .HasForeignKey(p => p.AdminUserId)
             .OnDelete(DeleteBehavior.Cascade);
        });
        CurrencySeed.Configure(mb);
    }
}