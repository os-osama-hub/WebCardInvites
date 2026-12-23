using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddCurrencies : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Currencies",
                columns: table => new
                {
                    CurrencyCode = table.Column<string>(type: "nvarchar(3)", maxLength: 3, nullable: false),
                    CurrencyNameAr = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    CurrencySymbolAr = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    CurrencyRatePerJod = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    CurrencyRoundStep = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    CurrencyIsActive = table.Column<bool>(type: "bit", nullable: false),
                    CurrencySortOrder = table.Column<int>(type: "int", nullable: false),
                    CurrencyUpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Currencies", x => x.CurrencyCode);
                    table.CheckConstraint("CK_Currency_Rate", "[CurrencyRatePerJod] > 0");
                    table.CheckConstraint("CK_Currency_Step", "[CurrencyRoundStep] > 0");
                });

            migrationBuilder.InsertData(
                table: "Currencies",
                columns: new[] { "CurrencyCode", "CurrencyIsActive", "CurrencyNameAr", "CurrencyRatePerJod", "CurrencyRoundStep", "CurrencySortOrder", "CurrencySymbolAr", "CurrencyUpdatedAt" },
                values: new object[,]
                {
                    { "AED", true, "درهم إماراتي", 5.18m, 1m, 4, "د.إ", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "BHD", true, "دينار بحريني", 0.532m, 0.5m, 7, "د.ب", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "DZD", true, "دينار جزائري", 185m, 50m, 12, "د.ج", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "EGP", true, "جنيه مصري", 70m, 5m, 10, "ج.م", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "IQD", true, "دينار عراقي", 1850m, 500m, 9, "د.ع", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "JOD", true, "دينار أردني", 1m, 1m, 1, "د.أ", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "KWD", true, "دينار كويتي", 0.435m, 0.5m, 5, "د.ك", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "MAD", true, "درهم مغربي", 13m, 1m, 11, "د.م", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "OMR", true, "ريال عُماني", 0.543m, 0.5m, 8, "ر.ع", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "QAR", true, "ريال قطري", 5.14m, 1m, 6, "ر.ق", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "SAR", true, "ريال سعودي", 5.30m, 1m, 3, "ر.س", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "TND", true, "دينار تونسي", 4.2m, 0.5m, 13, "د.ت", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "USD", true, "دولار أمريكي", 1.41m, 1m, 2, "$", new DateTime(2026, 11, 23, 0, 0, 0, 0, DateTimeKind.Utc) }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Currencies");
        }
    }
}
