using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class Forums : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_revision_metadatas_users_reviewed_by_id",
                table: "revision_metadatas");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes");

            migrationBuilder.DropIndex(
                name: "ix_revision_metadatas_reviewed_by_id",
                table: "revision_metadatas");

            migrationBuilder.DropColumn(
                name: "reviewed_at",
                table: "revision_metadatas");

            migrationBuilder.DropColumn(
                name: "reviewed_by_id",
                table: "revision_metadatas");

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

            migrationBuilder.AddColumn<bool>(
                name: "notify_review_comments",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "forum_threads",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    boards = table.Column<string[]>(type: "text[]", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_forum_threads", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "guitar_reviews",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    review = table.Column<string>(type: "character varying(10000)", maxLength: 10000, nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    is_hidden = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_reviews", x => x.id);
                    table.CheckConstraint("ck_guitar_reviews_nonempty", "review ~ '[^[:space:]]'");
                    table.ForeignKey(
                        name: "fk_guitar_reviews_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitar_reviews_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "forum_posts",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    thread_id = table.Column<int>(type: "integer", nullable: false),
                    number = table.Column<int>(type: "integer", nullable: false),
                    author_id = table.Column<int>(type: "integer", nullable: true),
                    reply_to_id = table.Column<int>(type: "integer", nullable: true),
                    body = table.Column<string>(type: "character varying(32768)", maxLength: 32768, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    edited_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_hidden = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_forum_posts", x => x.id);
                    table.ForeignKey(
                        name: "fk_forum_posts_forum_posts_reply_to_id",
                        column: x => x.reply_to_id,
                        principalTable: "forum_posts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_forum_posts_forum_threads_thread_id",
                        column: x => x.thread_id,
                        principalTable: "forum_threads",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_forum_posts_users_author_id",
                        column: x => x.author_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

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

            migrationBuilder.CreateTable(
                name: "review_comments",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    review_id = table.Column<int>(type: "integer", nullable: false),
                    number = table.Column<int>(type: "integer", nullable: false),
                    author_id = table.Column<int>(type: "integer", nullable: true),
                    reply_to_id = table.Column<int>(type: "integer", nullable: true),
                    body = table.Column<string>(type: "character varying(32768)", maxLength: 32768, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    edited_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_hidden = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_review_comments", x => x.id);
                    table.ForeignKey(
                        name: "fk_review_comments_guitar_reviews_review_id",
                        column: x => x.review_id,
                        principalTable: "guitar_reviews",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_review_comments_review_comments_reply_to_id",
                        column: x => x.reply_to_id,
                        principalTable: "review_comments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_review_comments_users_author_id",
                        column: x => x.author_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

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
                    followed = table.Column<bool>(type: "boolean", nullable: false),
                    review_commented = table.Column<bool>(type: "boolean", nullable: false),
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

            migrationBuilder.Sql("""
                INSERT INTO guitar_reviews (id, guitar_id, user_id, updated_at, review, is_hidden)
                SELECT id, guitar_id, user_id, updated_at, review, is_hidden
                FROM sound_profile_votes
                WHERE review IS NOT NULL;

                SELECT setval(
                    pg_get_serial_sequence('guitar_reviews', 'id'),
                    COALESCE(MAX(id), 1),
                    COUNT(*) > 0
                ) FROM guitar_reviews;

                DELETE FROM sound_profile_votes
                WHERE COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NULL;
                """);

            migrationBuilder.DropColumn(name: "is_hidden", table: "sound_profile_votes");
            migrationBuilder.DropColumn(name: "review", table: "sound_profile_votes");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes",
                sql: "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL");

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

            migrationBuilder.CreateIndex(
                name: "ix_forum_posts_author_id",
                table: "forum_posts",
                column: "author_id");

            migrationBuilder.CreateIndex(
                name: "ix_forum_posts_reply_to_id",
                table: "forum_posts",
                column: "reply_to_id");

            migrationBuilder.CreateIndex(
                name: "ix_forum_posts_thread_id_number",
                table: "forum_posts",
                columns: new[] { "thread_id", "number" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_forum_threads_boards",
                table: "forum_threads",
                column: "boards")
                .Annotation("Npgsql:IndexMethod", "gin");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_reviews_guitar_id_user_id",
                table: "guitar_reviews",
                columns: new[] { "guitar_id", "user_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_guitar_reviews_user_id",
                table: "guitar_reviews",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_review_comments_author_id",
                table: "review_comments",
                column: "author_id");

            migrationBuilder.CreateIndex(
                name: "ix_review_comments_reply_to_id",
                table: "review_comments",
                column: "reply_to_id");

            migrationBuilder.CreateIndex(
                name: "ix_review_comments_review_id_number",
                table: "review_comments",
                columns: new[] { "review_id", "number" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM forum_threads) OR EXISTS (SELECT 1 FROM review_comments)
                        OR EXISTS (SELECT 1 FROM discussion_follows) THEN
                        RAISE EXCEPTION 'Cannot roll back forums while discussion content or follows exist.';
                    END IF;
                END $$;
                """);

            migrationBuilder.DropTable(
                name: "discussion_follows");

            migrationBuilder.DropTable(
                name: "discussion_notifications");

            migrationBuilder.DropTable(
                name: "forum_posts");

            migrationBuilder.DropTable(
                name: "review_comments");

            migrationBuilder.DropTable(
                name: "forum_threads");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "notify_mentions",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "notify_replies",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "notify_review_comments",
                table: "AspNetUsers");

            migrationBuilder.AddColumn<bool>(
                name: "is_hidden",
                table: "sound_profile_votes",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "review",
                table: "sound_profile_votes",
                type: "character varying(10000)",
                maxLength: 10000,
                nullable: true);

            migrationBuilder.Sql("""
                INSERT INTO sound_profile_votes (guitar_id, user_id, updated_at, review, is_hidden)
                SELECT guitar_id, user_id, updated_at, review, is_hidden FROM guitar_reviews
                ON CONFLICT (guitar_id, user_id) DO UPDATE
                  SET review = EXCLUDED.review, is_hidden = EXCLUDED.is_hidden,
                      updated_at = GREATEST(sound_profile_votes.updated_at, EXCLUDED.updated_at);
                """);

            migrationBuilder.DropTable(name: "guitar_reviews");

            migrationBuilder.AddColumn<DateTime>(
                name: "reviewed_at",
                table: "revision_metadatas",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "reviewed_by_id",
                table: "revision_metadatas",
                type: "integer",
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes",
                sql: "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL OR COALESCE(review ~ '[^[:space:]]', FALSE)");

            migrationBuilder.CreateIndex(
                name: "ix_revision_metadatas_reviewed_by_id",
                table: "revision_metadatas",
                column: "reviewed_by_id");

            migrationBuilder.AddForeignKey(
                name: "fk_revision_metadatas_users_reviewed_by_id",
                table: "revision_metadatas",
                column: "reviewed_by_id",
                principalTable: "AspNetUsers",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }
    }
}
