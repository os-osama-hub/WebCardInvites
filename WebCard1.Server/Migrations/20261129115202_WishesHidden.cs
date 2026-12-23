using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class WishesHidden : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "InvitationWishesHidden",
                table: "Invitations",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InvitationWishesHidden",
                table: "Invitations");
        }
    }
}
