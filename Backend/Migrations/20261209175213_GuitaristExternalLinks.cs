using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class GuitaristExternalLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "guitarist_revisions_platforms",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    platform = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_platforms", x => new { x.guitarist_revision_id, x.position });
                    table.CheckConstraint("ck_guitarist_revisions_platforms_position", "position >= 0 AND position < 100");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_platforms_guitarist_revisions_guitarist",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revisions_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_websites", x => new { x.guitarist_revision_id, x.position });
                    table.CheckConstraint("ck_guitarist_revisions_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_websites_guitarist_revisions_guitarist_",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarists_platforms",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    platform = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_platforms", x => new { x.guitarist_id, x.position });
                    table.CheckConstraint("ck_guitarists_platforms_position", "position >= 0 AND position < 100");
                    table.ForeignKey(
                        name: "fk_guitarists_platforms_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarists_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_websites", x => new { x.guitarist_id, x.position });
                    table.CheckConstraint("ck_guitarists_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_guitarists_websites_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "guitarist_revisions_platforms");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_websites");

            migrationBuilder.DropTable(
                name: "guitarists_platforms");

            migrationBuilder.DropTable(
                name: "guitarists_websites");
        }
    }
}
