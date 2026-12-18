using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class RemoveTutorialComments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tutorial_comments");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tutorial_comments",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    author_id = table.Column<int>(type: "integer", nullable: true),
                    tutorial_id = table.Column<int>(type: "integer", nullable: false),
                    body = table.Column<string>(type: "character varying(32768)", maxLength: 32768, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    edited_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_hidden = table.Column<bool>(type: "boolean", nullable: false),
                    number = table.Column<int>(type: "integer", nullable: false),
                    reply_to_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_comments", x => x.id);
                    table.ForeignKey(
                        name: "fk_tutorial_comments_tutorial_comments_reply_to_id",
                        column: x => x.reply_to_id,
                        principalTable: "tutorial_comments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tutorial_comments_tutorials_tutorial_id",
                        column: x => x.tutorial_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tutorial_comments_users_author_id",
                        column: x => x.author_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_comments_author_id",
                table: "tutorial_comments",
                column: "author_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_comments_reply_to_id",
                table: "tutorial_comments",
                column: "reply_to_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_comments_tutorial_id_number",
                table: "tutorial_comments",
                columns: new[] { "tutorial_id", "number" },
                unique: true);
        }
    }
}
