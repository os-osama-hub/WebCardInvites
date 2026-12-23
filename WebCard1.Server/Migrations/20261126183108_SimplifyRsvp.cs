using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class SimplifyRsvp : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "FeaturePackage",
                keyColumns: new[] { "FeaturesFeatureId", "PackagesPackageId" },
                keyValues: new object[] { 4, 1 });

            migrationBuilder.UpdateData(
                table: "Features",
                keyColumn: "FeatureId",
                keyValue: 4,
                column: "FeatureIsActive",
                value: false);

            migrationBuilder.UpdateData(
                table: "Packages",
                keyColumn: "PackageId",
                keyValue: 1,
                columns: new[] { "PackageDescription", "PackagePrice" },
                values: new object[] { "تأكيد الحضور مع قائمة مباشرة + التهاني", 17m });

            migrationBuilder.InsertData(
                table: "SiteSettings",
                columns: new[] { "SiteSettingKey", "SiteSettingIsPublic", "SiteSettingLabelAr", "SiteSettingValue" },
                values: new object[,]
                {
                    { "DeleteUnpaidAfterDays", false, "حذف الطلبات بدون إيصال بعد كم يوم", "15" },
                    { "ExpireAfterDays", false, "الدعوة بتنتهي بعد المناسبة بكم يوم", "30" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "SiteSettings",
                keyColumn: "SiteSettingKey",
                keyValue: "DeleteUnpaidAfterDays");

            migrationBuilder.DeleteData(
                table: "SiteSettings",
                keyColumn: "SiteSettingKey",
                keyValue: "ExpireAfterDays");

            migrationBuilder.InsertData(
                table: "FeaturePackage",
                columns: new[] { "FeaturesFeatureId", "PackagesPackageId" },
                values: new object[] { 4, 1 });

            migrationBuilder.UpdateData(
                table: "Features",
                keyColumn: "FeatureId",
                keyValue: 4,
                column: "FeatureIsActive",
                value: true);

            migrationBuilder.UpdateData(
                table: "Packages",
                keyColumn: "PackageId",
                keyValue: 1,
                columns: new[] { "PackageDescription", "PackagePrice" },
                values: new object[] { "كل الميزات + صفحة حضور مباشرة + التهاني", 19m });
        }
    }
}
