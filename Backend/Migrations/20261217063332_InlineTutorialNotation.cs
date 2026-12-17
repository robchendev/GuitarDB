using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class InlineTutorialNotation : Migration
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
                name: "body",
                table: "tutorials",
                type: "character varying(120000)",
                maxLength: 120000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100000)",
                oldMaxLength: 100000);

            migrationBuilder.AlterColumn<string>(
                name: "body",
                table: "tutorial_revisions",
                type: "character varying(120000)",
                maxLength: 120000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100000)",
                oldMaxLength: 100000);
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
                name: "body",
                table: "tutorials",
                type: "character varying(100000)",
                maxLength: 100000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(120000)",
                oldMaxLength: 120000);

            migrationBuilder.AddColumn<bool>(
                name: "is_hidden",
                table: "tutorials",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("ALTER TABLE tutorials ALTER COLUMN is_hidden DROP DEFAULT;");

            migrationBuilder.AlterColumn<string>(
                name: "body",
                table: "tutorial_revisions",
                type: "character varying(100000)",
                maxLength: 100000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(120000)",
                oldMaxLength: 120000);
        }
    }
}
