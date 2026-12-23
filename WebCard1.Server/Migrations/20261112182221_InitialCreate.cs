using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace WebCard1.Server.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Features",
                columns: table => new
                {
                    FeatureId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FeatureKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    FeatureNameAr = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    FeatureDisplayText = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    FeatureType = table.Column<int>(type: "int", nullable: false),
                    FeaturePrice = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    FeatureRequiresKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    FeatureSortOrder = table.Column<int>(type: "int", nullable: false),
                    FeatureIsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Features", x => x.FeatureId);
                    table.CheckConstraint("CK_Feature_Price", "[FeaturePrice] >= 0");
                });

            migrationBuilder.CreateTable(
                name: "Packages",
                columns: table => new
                {
                    PackageId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PackageNameAr = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PackageDescription = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    PackagePrice = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    PackageOldPrice = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: true),
                    PackageIsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Packages", x => x.PackageId);
                    table.CheckConstraint("CK_Package_OldPrice", "[PackageOldPrice] IS NULL OR [PackageOldPrice] > [PackagePrice]");
                    table.CheckConstraint("CK_Package_Price", "[PackagePrice] >= 0");
                });

            migrationBuilder.CreateTable(
                name: "Templates",
                columns: table => new
                {
                    TemplateId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TemplateName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TemplateCategory = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    TemplateBasePrice = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    TemplateFolderName = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    TemplatePreviewImageUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    TemplateFieldsJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    TemplateIsActive = table.Column<bool>(type: "bit", nullable: false),
                    TemplateCreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Templates", x => x.TemplateId);
                    table.CheckConstraint("CK_Template_BasePrice", "[TemplateBasePrice] >= 0");
                });

            migrationBuilder.CreateTable(
                name: "FeaturePackage",
                columns: table => new
                {
                    FeaturesFeatureId = table.Column<int>(type: "int", nullable: false),
                    PackagesPackageId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeaturePackage", x => new { x.FeaturesFeatureId, x.PackagesPackageId });
                    table.ForeignKey(
                        name: "FK_FeaturePackage_Features_FeaturesFeatureId",
                        column: x => x.FeaturesFeatureId,
                        principalTable: "Features",
                        principalColumn: "FeatureId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FeaturePackage_Packages_PackagesPackageId",
                        column: x => x.PackagesPackageId,
                        principalTable: "Packages",
                        principalColumn: "PackageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "FeatureTemplate",
                columns: table => new
                {
                    FeaturesFeatureId = table.Column<int>(type: "int", nullable: false),
                    TemplatesTemplateId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeatureTemplate", x => new { x.FeaturesFeatureId, x.TemplatesTemplateId });
                    table.ForeignKey(
                        name: "FK_FeatureTemplate_Features_FeaturesFeatureId",
                        column: x => x.FeaturesFeatureId,
                        principalTable: "Features",
                        principalColumn: "FeatureId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FeatureTemplate_Templates_TemplatesTemplateId",
                        column: x => x.TemplatesTemplateId,
                        principalTable: "Templates",
                        principalColumn: "TemplateId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Invitations",
                columns: table => new
                {
                    InvitationId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    InvitationSlug = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    InvitationManageToken = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    TemplateId = table.Column<int>(type: "int", nullable: false),
                    InvitationCustomerName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    InvitationCustomerPhone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    InvitationFieldValuesJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    InvitationEventDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    InvitationTotalPrice = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    PackageId = table.Column<int>(type: "int", nullable: true),
                    InvitationRsvpWhatsAppNumber = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    InvitationStatus = table.Column<int>(type: "int", nullable: false),
                    InvitationPaymentProofUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    InvitationCreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Invitations", x => x.InvitationId);
                    table.CheckConstraint("CK_Invitation_TotalPrice", "[InvitationTotalPrice] >= 0");
                    table.ForeignKey(
                        name: "FK_Invitations_Packages_PackageId",
                        column: x => x.PackageId,
                        principalTable: "Packages",
                        principalColumn: "PackageId",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_Invitations_Templates_TemplateId",
                        column: x => x.TemplateId,
                        principalTable: "Templates",
                        principalColumn: "TemplateId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "FeatureInvitation",
                columns: table => new
                {
                    FeaturesFeatureId = table.Column<int>(type: "int", nullable: false),
                    InvitationsInvitationId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeatureInvitation", x => new { x.FeaturesFeatureId, x.InvitationsInvitationId });
                    table.ForeignKey(
                        name: "FK_FeatureInvitation_Features_FeaturesFeatureId",
                        column: x => x.FeaturesFeatureId,
                        principalTable: "Features",
                        principalColumn: "FeatureId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FeatureInvitation_Invitations_InvitationsInvitationId",
                        column: x => x.InvitationsInvitationId,
                        principalTable: "Invitations",
                        principalColumn: "InvitationId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Rsvps",
                columns: table => new
                {
                    RsvpId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    InvitationId = table.Column<int>(type: "int", nullable: false),
                    RsvpGuestName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    RsvpGuestsCount = table.Column<int>(type: "int", nullable: false),
                    RsvpIsAttending = table.Column<bool>(type: "bit", nullable: false),
                    RsvpCreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Rsvps", x => x.RsvpId);
                    table.CheckConstraint("CK_Rsvp_GuestsCount", "[RsvpGuestsCount] BETWEEN 1 AND 20");
                    table.ForeignKey(
                        name: "FK_Rsvps_Invitations_InvitationId",
                        column: x => x.InvitationId,
                        principalTable: "Invitations",
                        principalColumn: "InvitationId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Wishes",
                columns: table => new
                {
                    WishId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    InvitationId = table.Column<int>(type: "int", nullable: false),
                    WishGuestName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    WishMessage = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    WishIsVisible = table.Column<bool>(type: "bit", nullable: false),
                    WishCreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Wishes", x => x.WishId);
                    table.CheckConstraint("CK_Wish_Message", "LEN([WishMessage]) > 0");
                    table.ForeignKey(
                        name: "FK_Wishes_Invitations_InvitationId",
                        column: x => x.InvitationId,
                        principalTable: "Invitations",
                        principalColumn: "InvitationId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "Features",
                columns: new[] { "FeatureId", "FeatureDisplayText", "FeatureIsActive", "FeatureKey", "FeatureNameAr", "FeaturePrice", "FeatureRequiresKey", "FeatureSortOrder", "FeatureType" },
                values: new object[,]
                {
                    { 1, "نعتذر عن استقبال الأطفال", true, "no_kids", "عدم اصطحاب الأطفال", 0m, null, 1, 0 },
                    { 2, "يُرجى عدم التصوير", true, "no_photos", "عدم التصوير", 0m, null, 2, 0 },
                    { 3, null, true, "rsvp", "تأكيد الحضور", 3m, null, 3, 1 },
                    { 4, null, true, "rsvp_link", "رابط قائمة الحضور", 2m, "rsvp", 4, 1 },
                    { 5, null, true, "wishes", "تهاني الضيوف", 2m, null, 5, 1 }
                });

            migrationBuilder.InsertData(
                table: "Packages",
                columns: new[] { "PackageId", "PackageDescription", "PackageIsActive", "PackageNameAr", "PackageOldPrice", "PackagePrice" },
                values: new object[] { 1, "كل الميزات + صفحة حضور مباشرة + التهاني", true, "الباقة المميزة", 25m, 19m });

            migrationBuilder.InsertData(
                table: "FeaturePackage",
                columns: new[] { "FeaturesFeatureId", "PackagesPackageId" },
                values: new object[,]
                {
                    { 3, 1 },
                    { 4, 1 },
                    { 5, 1 }
                });

            migrationBuilder.CreateIndex(
                name: "IX_FeatureInvitation_InvitationsInvitationId",
                table: "FeatureInvitation",
                column: "InvitationsInvitationId");

            migrationBuilder.CreateIndex(
                name: "IX_FeaturePackage_PackagesPackageId",
                table: "FeaturePackage",
                column: "PackagesPackageId");

            migrationBuilder.CreateIndex(
                name: "IX_Features_FeatureKey",
                table: "Features",
                column: "FeatureKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FeatureTemplate_TemplatesTemplateId",
                table: "FeatureTemplate",
                column: "TemplatesTemplateId");

            migrationBuilder.CreateIndex(
                name: "IX_Invitations_InvitationManageToken",
                table: "Invitations",
                column: "InvitationManageToken",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Invitations_InvitationSlug",
                table: "Invitations",
                column: "InvitationSlug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Invitations_InvitationStatus",
                table: "Invitations",
                column: "InvitationStatus");

            migrationBuilder.CreateIndex(
                name: "IX_Invitations_PackageId",
                table: "Invitations",
                column: "PackageId");

            migrationBuilder.CreateIndex(
                name: "IX_Invitations_TemplateId",
                table: "Invitations",
                column: "TemplateId");

            migrationBuilder.CreateIndex(
                name: "IX_Packages_PackageNameAr",
                table: "Packages",
                column: "PackageNameAr",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Rsvps_InvitationId",
                table: "Rsvps",
                column: "InvitationId");

            migrationBuilder.CreateIndex(
                name: "IX_Templates_TemplateFolderName",
                table: "Templates",
                column: "TemplateFolderName",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Templates_TemplateName",
                table: "Templates",
                column: "TemplateName",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Wishes_InvitationId",
                table: "Wishes",
                column: "InvitationId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FeatureInvitation");

            migrationBuilder.DropTable(
                name: "FeaturePackage");

            migrationBuilder.DropTable(
                name: "FeatureTemplate");

            migrationBuilder.DropTable(
                name: "Rsvps");

            migrationBuilder.DropTable(
                name: "Wishes");

            migrationBuilder.DropTable(
                name: "Features");

            migrationBuilder.DropTable(
                name: "Invitations");

            migrationBuilder.DropTable(
                name: "Packages");

            migrationBuilder.DropTable(
                name: "Templates");
        }
    }
}
