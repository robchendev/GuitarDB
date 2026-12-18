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
            migrationBuilder.DropColumn(
                name: "is_hidden",
                table: "tutorials");

            migrationBuilder.DropColumn(
                name: "body",
                table: "tutorials");

            migrationBuilder.AddColumn<byte[]>(
                name: "body",
                table: "tutorials",
                type: "bytea",
                nullable: false);

            migrationBuilder.DropColumn(
                name: "body",
                table: "tutorial_revisions");

            migrationBuilder.AddColumn<byte[]>(
                name: "body",
                table: "tutorial_revisions",
                type: "bytea",
                nullable: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "body",
                table: "tutorials");

            migrationBuilder.AddColumn<string>(
                name: "body",
                table: "tutorials",
                type: "character varying(100000)",
                maxLength: 100000,
                nullable: false);

            migrationBuilder.AddColumn<bool>(
                name: "is_hidden",
                table: "tutorials",
                type: "boolean",
                nullable: false);

            migrationBuilder.DropColumn(
                name: "body",
                table: "tutorial_revisions");

            migrationBuilder.AddColumn<string>(
                name: "body",
                table: "tutorial_revisions",
                type: "character varying(100000)",
                maxLength: 100000,
                nullable: false);
        }
    }
}
