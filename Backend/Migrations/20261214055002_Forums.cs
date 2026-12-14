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
            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes");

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
                    body = table.Column<string>(type: "character varying(32768)", maxLength: 32768, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    edited_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_hidden = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_forum_posts", x => x.id);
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
                name: "review_comments",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    review_id = table.Column<int>(type: "integer", nullable: false),
                    number = table.Column<int>(type: "integer", nullable: false),
                    author_id = table.Column<int>(type: "integer", nullable: true),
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
                        name: "fk_review_comments_users_author_id",
                        column: x => x.author_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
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
                name: "ix_forum_posts_author_id",
                table: "forum_posts",
                column: "author_id");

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
                    IF EXISTS (SELECT 1 FROM forum_threads) OR EXISTS (SELECT 1 FROM review_comments) THEN
                        RAISE EXCEPTION 'Cannot roll back forums while discussion content exists.';
                    END IF;
                END $$;
                """);

            migrationBuilder.DropTable(
                name: "forum_posts");

            migrationBuilder.DropTable(
                name: "review_comments");

            migrationBuilder.DropTable(
                name: "forum_threads");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes");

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

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes",
                sql: "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL OR COALESCE(review ~ '[^[:space:]]', FALSE)");
        }
    }
}
