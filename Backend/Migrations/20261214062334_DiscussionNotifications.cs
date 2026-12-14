using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class DiscussionNotifications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "reply_to_id",
                table: "review_comments",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "reply_to_id",
                table: "forum_posts",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "notify_mentions",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "notify_replies",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "discussion_notifications",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    recipient_id = table.Column<int>(type: "integer", nullable: false),
                    forum_post_id = table.Column<int>(type: "integer", nullable: true),
                    review_comment_id = table.Column<int>(type: "integer", nullable: true),
                    mentioned = table.Column<bool>(type: "boolean", nullable: false),
                    replied = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    read_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_discussion_notifications", x => x.id);
                    table.CheckConstraint("ck_discussion_notifications_source", "(forum_post_id IS NULL) <> (review_comment_id IS NULL)");
                    table.ForeignKey(
                        name: "fk_discussion_notifications_asp_net_users_recipient_id",
                        column: x => x.recipient_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_discussion_notifications_forum_posts_forum_post_id",
                        column: x => x.forum_post_id,
                        principalTable: "forum_posts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_discussion_notifications_review_comments_review_comment_id",
                        column: x => x.review_comment_id,
                        principalTable: "review_comments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_review_comments_reply_to_id",
                table: "review_comments",
                column: "reply_to_id");

            migrationBuilder.CreateIndex(
                name: "ix_forum_posts_reply_to_id",
                table: "forum_posts",
                column: "reply_to_id");

            migrationBuilder.CreateIndex(
                name: "ix_discussion_notifications_forum_post_id",
                table: "discussion_notifications",
                column: "forum_post_id");

            migrationBuilder.CreateIndex(
                name: "ix_discussion_notifications_recipient_id",
                table: "discussion_notifications",
                column: "recipient_id",
                filter: "read_at IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_discussion_notifications_recipient_id_id",
                table: "discussion_notifications",
                columns: new[] { "recipient_id", "id" });

            migrationBuilder.CreateIndex(
                name: "ix_discussion_notifications_review_comment_id",
                table: "discussion_notifications",
                column: "review_comment_id");

            migrationBuilder.AddForeignKey(
                name: "fk_forum_posts_forum_posts_reply_to_id",
                table: "forum_posts",
                column: "reply_to_id",
                principalTable: "forum_posts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_review_comments_review_comments_reply_to_id",
                table: "review_comments",
                column: "reply_to_id",
                principalTable: "review_comments",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_forum_posts_forum_posts_reply_to_id",
                table: "forum_posts");

            migrationBuilder.DropForeignKey(
                name: "fk_review_comments_review_comments_reply_to_id",
                table: "review_comments");

            migrationBuilder.DropTable(
                name: "discussion_notifications");

            migrationBuilder.DropIndex(
                name: "ix_review_comments_reply_to_id",
                table: "review_comments");

            migrationBuilder.DropIndex(
                name: "ix_forum_posts_reply_to_id",
                table: "forum_posts");

            migrationBuilder.DropColumn(
                name: "reply_to_id",
                table: "review_comments");

            migrationBuilder.DropColumn(
                name: "reply_to_id",
                table: "forum_posts");

            migrationBuilder.DropColumn(
                name: "notify_mentions",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "notify_replies",
                table: "AspNetUsers");
        }
    }
}
