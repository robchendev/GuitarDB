using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddBrandAndLuthierWebsites : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "brand_revisions_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    brand_revision_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_brand_revisions_websites", x => new { x.brand_revision_id, x.position });
                    table.CheckConstraint("ck_brand_revisions_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_brand_revisions_websites_brand_revisions_brand_revision_id",
                        column: x => x.brand_revision_id,
                        principalTable: "brand_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "brands_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    brand_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_brands_websites", x => new { x.brand_id, x.position });
                    table.CheckConstraint("ck_brands_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_brands_websites_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "luthier_revisions_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    luthier_revision_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_luthier_revisions_websites", x => new { x.luthier_revision_id, x.position });
                    table.CheckConstraint("ck_luthier_revisions_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_luthier_revisions_websites_luthier_revisions_luthier_revisi",
                        column: x => x.luthier_revision_id,
                        principalTable: "luthier_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "luthiers_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    luthier_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_luthiers_websites", x => new { x.luthier_id, x.position });
                    table.CheckConstraint("ck_luthiers_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_luthiers_websites_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "brand_revisions_websites");

            migrationBuilder.DropTable(
                name: "brands_websites");

            migrationBuilder.DropTable(
                name: "luthier_revisions_websites");

            migrationBuilder.DropTable(
                name: "luthiers_websites");
        }
    }
}
