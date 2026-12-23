using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class PushSubscriptions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AdminPushSubscriptions",
                columns: table => new
                {
                    AdminPushSubscriptionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AdminUserId = table.Column<int>(type: "int", nullable: false),
                    AdminPushSubscriptionEndpoint = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    AdminPushSubscriptionP256dh = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    AdminPushSubscriptionAuth = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    AdminPushSubscriptionCreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AdminPushSubscriptions", x => x.AdminPushSubscriptionId);
                    table.ForeignKey(
                        name: "FK_AdminPushSubscriptions_AdminUsers_AdminUserId",
                        column: x => x.AdminUserId,
                        principalTable: "AdminUsers",
                        principalColumn: "AdminUserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AdminPushSubscriptions_AdminPushSubscriptionEndpoint",
                table: "AdminPushSubscriptions",
                column: "AdminPushSubscriptionEndpoint",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AdminPushSubscriptions_AdminUserId",
                table: "AdminPushSubscriptions",
                column: "AdminUserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AdminPushSubscriptions");
        }
    }
}
