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
            migrationBuilder.Sql("""
                LOCK TABLE tutorials IN ACCESS EXCLUSIVE MODE;
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM tutorials WHERE is_hidden) THEN
                        RAISE EXCEPTION 'Cannot remove tutorial visibility while hidden tutorials exist.';
                    END IF;
                END $$;
                """);

            migrationBuilder.DropColumn(
                name: "is_hidden",
                table: "tutorials");

            migrationBuilder.AlterColumn<string>(
                name: "body", table: "tutorials", type: "character varying(120000)", maxLength: 120000, nullable: false,
                oldClrType: typeof(string), oldType: "character varying(100000)", oldMaxLength: 100000);
            migrationBuilder.AlterColumn<string>(
                name: "body", table: "tutorial_revisions", type: "character varying(120000)", maxLength: 120000, nullable: false,
                oldClrType: typeof(string), oldType: "character varying(100000)", oldMaxLength: 100000);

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
            migrationBuilder.Sql("""
                LOCK TABLE tutorials, tutorial_revisions IN ACCESS EXCLUSIVE MODE;
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM tutorials WHERE length(body) > 100000)
                       OR EXISTS (SELECT 1 FROM tutorial_revisions WHERE length(body) > 100000) THEN
                        RAISE EXCEPTION 'Cannot reduce tutorial body length while longer bodies exist.';
                    END IF;
                END $$;
                """);
            migrationBuilder.AlterColumn<string>(
                name: "body", table: "tutorials", type: "character varying(100000)", maxLength: 100000, nullable: false,
                oldClrType: typeof(string), oldType: "character varying(120000)", oldMaxLength: 120000);
            migrationBuilder.AlterColumn<string>(
                name: "body", table: "tutorial_revisions", type: "character varying(100000)", maxLength: 100000, nullable: false,
                oldClrType: typeof(string), oldType: "character varying(120000)", oldMaxLength: 120000);

            migrationBuilder.DropTable(
                name: "tutorial_notation_references");

            migrationBuilder.DropTable(
                name: "notation_scores");

            migrationBuilder.AddColumn<bool>(
                name: "is_hidden",
                table: "tutorials",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("ALTER TABLE tutorials ALTER COLUMN is_hidden DROP DEFAULT;");
        }
    }
}
