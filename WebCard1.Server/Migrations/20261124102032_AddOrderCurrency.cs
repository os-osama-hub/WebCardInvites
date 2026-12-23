using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddOrderCurrency : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "InvitationAmountInCurrency",
                table: "Invitations",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<string>(
                name: "InvitationCountryCode",
                table: "Invitations",
                type: "nvarchar(2)",
                maxLength: 2,
                nullable: false,
                defaultValue: "JO");

            migrationBuilder.AddColumn<string>(
                name: "InvitationCurrencyCode",
                table: "Invitations",
                type: "nvarchar(3)",
                maxLength: 3,
                nullable: false,
                defaultValue: "JOD");

            migrationBuilder.AddColumn<int>(
                name: "InvitationPaymentMethod",
                table: "Invitations",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<decimal>(
                name: "InvitationRateUsed",
                table: "Invitations",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: false,
                defaultValue: 1m);

            migrationBuilder.AddColumn<string>(
                name: "InvitationTransferMtcn",
                table: "Invitations",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "InvitationTransferSenderName",
                table: "Invitations",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.InsertData(
                table: "SiteSettings",
                columns: new[] { "SiteSettingKey", "SiteSettingIsPublic", "SiteSettingLabelAr", "SiteSettingValue" },
                values: new object[,]
                {
                    { "TransferReceiverCity", true, "مدينة استلام الحوالات", "Amman" },
                    { "TransferReceiverName", true, "اسم مستلم الحوالات (بالإنجليزي زي الهوية بالزبط)", "" },
                    { "TransferReceiverPhone", true, "رقم تلفون مستلم الحوالات (اختياري)", "" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "SiteSettings",
                keyColumn: "SiteSettingKey",
                keyValue: "TransferReceiverCity");

            migrationBuilder.DeleteData(
                table: "SiteSettings",
                keyColumn: "SiteSettingKey",
                keyValue: "TransferReceiverName");

            migrationBuilder.DeleteData(
                table: "SiteSettings",
                keyColumn: "SiteSettingKey",
                keyValue: "TransferReceiverPhone");

            migrationBuilder.DropColumn(
                name: "InvitationAmountInCurrency",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationCountryCode",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationCurrencyCode",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationPaymentMethod",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationRateUsed",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationTransferMtcn",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationTransferSenderName",
                table: "Invitations");
        }
    }
}
