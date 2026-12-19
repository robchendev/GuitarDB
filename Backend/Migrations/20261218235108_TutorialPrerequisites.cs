using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class TutorialPrerequisites : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tutorial_prerequisites",
                columns: table => new
                {
                    prerequisite_id = table.Column<int>(type: "integer", nullable: false),
                    tutorial_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tutorial_prerequisites", x => new { x.tutorial_id, x.prerequisite_id });
                    table.ForeignKey(
                        name: "fk_tutorial_prerequisites_tutorials_prerequisite_id",
                        column: x => x.prerequisite_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tutorial_prerequisites_tutorials_tutorial_id",
                        column: x => x.tutorial_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_revision_prerequisites",
                columns: table => new
                {
                    prerequisite_id = table.Column<int>(type: "integer", nullable: false),
                    tutorial_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_revision_prerequisites", x => new { x.tutorial_revision_id, x.prerequisite_id });
                    table.ForeignKey(
                        name: "fk_tutorial_revision_prerequisites_tutorial_revisions_tutorial",
                        column: x => x.tutorial_revision_id,
                        principalTable: "tutorial_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tutorial_revision_prerequisites_tutorials_prerequisite_id",
                        column: x => x.prerequisite_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_prerequisites_prerequisite_id",
                table: "tutorial_prerequisites",
                column: "prerequisite_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_revision_prerequisites_prerequisite_id",
                table: "tutorial_revision_prerequisites",
                column: "prerequisite_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tutorial_prerequisites");

            migrationBuilder.DropTable(
                name: "tutorial_revision_prerequisites");
        }
    }
}
