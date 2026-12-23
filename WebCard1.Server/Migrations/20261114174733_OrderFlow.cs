using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class OrderFlow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "InvitationActivatedAt",
                table: "Invitations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "InvitationAdminNote",
                table: "Invitations",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "InvitationCustomerEmail",
                table: "Invitations",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "InvitationOrderNumber",
                table: "Invitations",
                type: "nvarchar(12)",
                maxLength: 12,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<DateTime>(
                name: "InvitationPaymentSubmittedAt",
                table: "Invitations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Invitations_InvitationOrderNumber",
                table: "Invitations",
                column: "InvitationOrderNumber",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Invitations_InvitationOrderNumber",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationActivatedAt",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationAdminNote",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationCustomerEmail",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationOrderNumber",
                table: "Invitations");

            migrationBuilder.DropColumn(
                name: "InvitationPaymentSubmittedAt",
                table: "Invitations");
        }
    }
}
