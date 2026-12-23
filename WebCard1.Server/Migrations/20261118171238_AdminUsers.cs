using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class AdminUsers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AdminUsers",
                columns: table => new
                {
                    AdminUserId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AdminUserName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    AdminUserPasswordHash = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    AdminUserCreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    AdminUserLastLoginAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AdminUsers", x => x.AdminUserId);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AdminUsers_AdminUserName",
                table: "AdminUsers",
                column: "AdminUserName",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AdminUsers");
        }
    }
}
