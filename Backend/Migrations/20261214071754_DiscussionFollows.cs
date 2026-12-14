using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class DiscussionFollows : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "followed",
                table: "discussion_notifications",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "review_commented",
                table: "discussion_notifications",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "notify_review_comments",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "discussion_follows",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    forum_thread_id = table.Column<int>(type: "integer", nullable: true),
                    guitar_review_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_discussion_follows", x => x.id);
                    table.CheckConstraint("ck_discussion_follows_target", "(forum_thread_id IS NULL) <> (guitar_review_id IS NULL)");
                    table.ForeignKey(
                        name: "fk_discussion_follows_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_discussion_follows_forum_threads_forum_thread_id",
                        column: x => x.forum_thread_id,
                        principalTable: "forum_threads",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_discussion_follows_guitar_reviews_guitar_review_id",
                        column: x => x.guitar_review_id,
                        principalTable: "guitar_reviews",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_discussion_follows_forum_thread_id_user_id",
                table: "discussion_follows",
                columns: new[] { "forum_thread_id", "user_id" },
                unique: true,
                filter: "forum_thread_id IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_discussion_follows_guitar_review_id_user_id",
                table: "discussion_follows",
                columns: new[] { "guitar_review_id", "user_id" },
                unique: true,
                filter: "guitar_review_id IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_discussion_follows_user_id",
                table: "discussion_follows",
                column: "user_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "discussion_follows");

            migrationBuilder.DropColumn(
                name: "followed",
                table: "discussion_notifications");

            migrationBuilder.DropColumn(
                name: "review_commented",
                table: "discussion_notifications");

            migrationBuilder.DropColumn(
                name: "notify_review_comments",
                table: "AspNetUsers");
        }
    }
}
