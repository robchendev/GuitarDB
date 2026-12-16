using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddTutorials : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tutorial_tags",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    is_group_only = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    parent_id = table.Column<int>(type: "integer", nullable: true),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_tags", x => x.id);
                    table.ForeignKey(
                        name: "fk_tutorial_tags_tutorial_tags_parent_id",
                        column: x => x.parent_id,
                        principalTable: "tutorial_tags",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "tutorials",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    is_hidden = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by_id = table.Column<int>(type: "integer", nullable: true),
                    source_key = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    source_url = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    source_revision = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    body = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorials", x => x.id);
                    table.ForeignKey(
                        name: "fk_tutorials_users_created_by_id",
                        column: x => x.created_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_comments",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    tutorial_id = table.Column<int>(type: "integer", nullable: false),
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

            migrationBuilder.CreateTable(
                name: "tutorial_import_records",
                columns: table => new
                {
                    source_key = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    tutorial_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_import_records", x => x.source_key);
                    table.ForeignKey(
                        name: "fk_tutorial_import_records_tutorials_tutorial_id",
                        column: x => x.tutorial_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_likes",
                columns: table => new
                {
                    tutorial_id = table.Column<int>(type: "integer", nullable: false),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_likes", x => new { x.tutorial_id, x.user_id });
                    table.ForeignKey(
                        name: "fk_tutorial_likes_tutorials_tutorial_id",
                        column: x => x.tutorial_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tutorial_likes_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    tutorial_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    body = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_tutorial_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tutorial_revisions_tutorials_tutorial_id",
                        column: x => x.tutorial_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_tag_links",
                columns: table => new
                {
                    tags_id = table.Column<int>(type: "integer", nullable: false),
                    tutorial_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_tag_links", x => new { x.tags_id, x.tutorial_id });
                    table.ForeignKey(
                        name: "fk_tutorial_tag_links_tutorial_tags_tags_id",
                        column: x => x.tags_id,
                        principalTable: "tutorial_tags",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tutorial_tag_links_tutorials_tutorial_id",
                        column: x => x.tutorial_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_revision_tags",
                columns: table => new
                {
                    tags_id = table.Column<int>(type: "integer", nullable: false),
                    tutorial_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_revision_tags", x => new { x.tags_id, x.tutorial_revision_id });
                    table.ForeignKey(
                        name: "fk_tutorial_revision_tags_tutorial_revisions_tutorial_revision",
                        column: x => x.tutorial_revision_id,
                        principalTable: "tutorial_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tutorial_revision_tags_tutorial_tags_tags_id",
                        column: x => x.tags_id,
                        principalTable: "tutorial_tags",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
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

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_import_records_tutorial_id",
                table: "tutorial_import_records",
                column: "tutorial_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_likes_created_at",
                table: "tutorial_likes",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_likes_user_id",
                table: "tutorial_likes",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_revision_tags_tutorial_revision_id",
                table: "tutorial_revision_tags",
                column: "tutorial_revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_revisions_tutorial_id",
                table: "tutorial_revisions",
                column: "tutorial_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_tag_links_tutorial_id",
                table: "tutorial_tag_links",
                column: "tutorial_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_tags_normalized_name",
                table: "tutorial_tags",
                column: "normalized_name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_tags_parent_id",
                table: "tutorial_tags",
                column: "parent_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorials_created_at",
                table: "tutorials",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_tutorials_created_by_id",
                table: "tutorials",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorials_source_key",
                table: "tutorials",
                column: "source_key",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tutorial_comments");

            migrationBuilder.DropTable(
                name: "tutorial_import_records");

            migrationBuilder.DropTable(
                name: "tutorial_likes");

            migrationBuilder.DropTable(
                name: "tutorial_revision_tags");

            migrationBuilder.DropTable(
                name: "tutorial_tag_links");

            migrationBuilder.DropTable(
                name: "tutorial_revisions");

            migrationBuilder.DropTable(
                name: "tutorial_tags");

            migrationBuilder.DropTable(
                name: "tutorials");
        }
    }
}
