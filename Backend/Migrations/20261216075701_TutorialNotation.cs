using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class TutorialNotation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "notation_scores",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_by_id = table.Column<int>(type: "integer", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    format_version = table.Column<int>(type: "integer", nullable: false),
                    bar_count = table.Column<int>(type: "integer", nullable: false),
                    note_count = table.Column<int>(type: "integer", nullable: false),
                    track_count = table.Column<int>(type: "integer", nullable: false),
                    uncompressed_bytes = table.Column<int>(type: "integer", nullable: false),
                    compressed_data = table.Column<byte[]>(type: "bytea", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_notation_scores", x => x.id);
                    table.ForeignKey(
                        name: "fk_notation_scores_users_created_by_id",
                        column: x => x.created_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_notation_references",
                columns: table => new
                {
                    tutorial_revision_id = table.Column<int>(type: "integer", nullable: false),
                    notation_score_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_notation_references", x => new { x.tutorial_revision_id, x.notation_score_id });
                    table.ForeignKey(
                        name: "fk_tutorial_notation_references_notation_scores_notation_score",
                        column: x => x.notation_score_id,
                        principalTable: "notation_scores",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tutorial_notation_references_tutorial_revisions_tutorial_re",
                        column: x => x.tutorial_revision_id,
                        principalTable: "tutorial_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_notation_scores_created_by_id",
                table: "notation_scores",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_notation_references_notation_score_id",
                table: "tutorial_notation_references",
                column: "notation_score_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tutorial_notation_references");

            migrationBuilder.DropTable(
                name: "notation_scores");
        }
    }
}
