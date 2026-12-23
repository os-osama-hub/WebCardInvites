using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddInvitationUpdatedAt : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "InvitationUpdatedAt",
                table: "Invitations",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InvitationUpdatedAt",
                table: "Invitations");
        }
    }
}
