using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class SiteSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SiteSettings",
                columns: table => new
                {
                    SiteSettingKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    SiteSettingValue = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    SiteSettingLabelAr = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SiteSettingIsPublic = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteSettings", x => x.SiteSettingKey);
                });

            migrationBuilder.InsertData(
                table: "SiteSettings",
                columns: new[] { "SiteSettingKey", "SiteSettingIsPublic", "SiteSettingLabelAr", "SiteSettingValue" },
                values: new object[,]
                {
                    { "AdminEmail", false, "إيميلك لإشعارات الطلبات", "" },
                    { "BusinessWhatsApp", true, "رقم واتساب web_card1", "" },
                    { "CliqAlias", true, "اسم CliQ (Alias) أو الرقم", "" },
                    { "CliqReceiverName", true, "اسم المستلم بـ CliQ", "" },
                    { "DeliveryHours", true, "مدة تسليم الدعوة (بالساعات)", "12" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SiteSettings");
        }
    }
}
