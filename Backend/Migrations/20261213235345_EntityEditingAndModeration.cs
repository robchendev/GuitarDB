using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class EntityEditingAndModeration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_brand_revisions_brand_revision_id",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_luthier_revisions_luthier_revision_id",
                table: "guitar_revisions");

            migrationBuilder.DropTable(
                name: "guitarist_revision_pending_brands");

            migrationBuilder.DropTable(
                name: "guitarist_revision_pending_guitars");

            migrationBuilder.DropTable(
                name: "guitarist_revision_pending_luthiers");

            migrationBuilder.DropTable(
                name: "user_brand_verifications");

            migrationBuilder.DropTable(
                name: "user_guitar_verifications");

            migrationBuilder.DropTable(
                name: "user_guitarist_verifications");

            migrationBuilder.DropTable(
                name: "user_luthier_verifications");

            migrationBuilder.DropTable(
                name: "verification_requests");

            migrationBuilder.DropIndex(
                name: "ix_guitarist_revisions_normalized_name",
                table: "guitarist_revisions");

            migrationBuilder.DropIndex(
                name: "ix_guitar_revisions_brand_revision_id",
                table: "guitar_revisions");

            migrationBuilder.DropIndex(
                name: "ix_guitar_revisions_luthier_revision_id",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitar_revision_brand_target",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitar_revision_luthier_target",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "normalized_name",
                table: "guitarist_revisions");

            migrationBuilder.DropColumn(
                name: "brand_revision_id",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "luthier_revision_id",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "show_brand_verifications",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "show_guitar_verifications",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "show_luthier_verifications",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "show_guitarist_verifications",
                table: "AspNetUsers");

            migrationBuilder.AddColumn<bool>(
                name: "show_guitarist_link", table: "AspNetUsers",
                type: "boolean", nullable: false, defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "exclude_votes", table: "AspNetUsers",
                type: "boolean", nullable: false, defaultValue: false);

            migrationBuilder.Sql("""
                DELETE FROM "AspNetUserRoles"
                WHERE role_id IN (SELECT id FROM "AspNetRoles" WHERE normalized_name = 'TRUSTED');
                DELETE FROM "AspNetRoles" WHERE normalized_name = 'TRUSTED';
                """);

            migrationBuilder.AddColumn<bool>(
                name: "is_hidden",
                table: "sound_profile_votes",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "sound_profile_votes",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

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

            migrationBuilder.AddColumn<bool>(
                name: "is_locked",
                table: "luthiers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "luthiers",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            migrationBuilder.AddColumn<bool>(
                name: "is_locked",
                table: "guitars",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "guitars",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            migrationBuilder.AddColumn<bool>(
                name: "is_locked",
                table: "guitarists",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "guitarists",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            migrationBuilder.AddColumn<bool>(
                name: "is_locked",
                table: "brands",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "brands",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            migrationBuilder.AddColumn<bool>(
                name: "can_edit",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "can_review",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "can_vote",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "guitarist_account_links",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    linked_by_id = table.Column<int>(type: "integer", nullable: true),
                    linked_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_account_links", x => x.user_id);
                    table.ForeignKey(
                        name: "fk_guitarist_account_links_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarist_account_links_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarist_account_links_users_linked_by_id",
                        column: x => x.linked_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_link_requests",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    proof = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                    status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    reviewed_by_id = table.Column<int>(type: "integer", nullable: true),
                    reviewed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_link_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_guitarist_link_requests_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarist_link_requests_users_reviewed_by_id",
                        column: x => x.reviewed_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_guitarist_link_requests_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "moderation_audits",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    actor_id = table.Column<int>(type: "integer", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    action = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    target_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    target_id = table.Column<int>(type: "integer", nullable: false),
                    before = table.Column<string>(type: "text", nullable: false),
                    after = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_moderation_audits", x => x.id);
                    table.ForeignKey(
                        name: "fk_moderation_audits_users_actor_id",
                        column: x => x.actor_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "moderation_settings",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    editing_paused = table.Column<bool>(type: "boolean", nullable: false),
                    reviews_paused = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_moderation_settings", x => x.id);
                    table.CheckConstraint("ck_moderation_settings_singleton", "id = 1");
                });

            migrationBuilder.InsertData(
                table: "moderation_settings",
                columns: new[] { "id", "editing_paused", "reviews_paused" },
                values: new object[] { 1, false, false });

            migrationBuilder.CreateIndex(
                name: "ix_revision_metadatas_reviewed_by_id",
                table: "revision_metadatas",
                column: "reviewed_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_account_links_guitarist_id",
                table: "guitarist_account_links",
                column: "guitarist_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_account_links_linked_by_id",
                table: "guitarist_account_links",
                column: "linked_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_link_requests_guitarist_id",
                table: "guitarist_link_requests",
                column: "guitarist_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_link_requests_reviewed_by_id",
                table: "guitarist_link_requests",
                column: "reviewed_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_link_requests_status_id",
                table: "guitarist_link_requests",
                columns: new[] { "status", "id" });

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_link_requests_user_id_guitarist_id",
                table: "guitarist_link_requests",
                columns: new[] { "user_id", "guitarist_id" },
                unique: true,
                filter: "status = 'Pending'");

            migrationBuilder.CreateIndex(
                name: "ix_moderation_audits_actor_id",
                table: "moderation_audits",
                column: "actor_id");

            migrationBuilder.AddForeignKey(
                name: "fk_revision_metadatas_users_reviewed_by_id",
                table: "revision_metadatas",
                column: "reviewed_by_id",
                principalTable: "AspNetUsers",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_revision_metadatas_users_reviewed_by_id",
                table: "revision_metadatas");

            migrationBuilder.DropTable(
                name: "guitarist_account_links");

            migrationBuilder.DropTable(
                name: "guitarist_link_requests");

            migrationBuilder.DropTable(
                name: "moderation_audits");

            migrationBuilder.DropTable(
                name: "moderation_settings");

            migrationBuilder.DropIndex(
                name: "ix_revision_metadatas_reviewed_by_id",
                table: "revision_metadatas");

            migrationBuilder.DropColumn(
                name: "is_hidden",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "reviewed_at",
                table: "revision_metadatas");

            migrationBuilder.DropColumn(
                name: "reviewed_by_id",
                table: "revision_metadatas");

            migrationBuilder.DropColumn(
                name: "is_locked",
                table: "luthiers");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "luthiers");

            migrationBuilder.DropColumn(
                name: "is_locked",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "is_locked",
                table: "guitarists");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "guitarists");

            migrationBuilder.DropColumn(
                name: "is_locked",
                table: "brands");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "brands");

            migrationBuilder.DropColumn(
                name: "can_edit",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "can_review",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "can_vote",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "show_guitarist_link",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "exclude_votes",
                table: "AspNetUsers");

            migrationBuilder.AddColumn<bool>(
                name: "show_luthier_verifications", table: "AspNetUsers",
                type: "boolean", nullable: false, defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "show_guitarist_verifications", table: "AspNetUsers",
                type: "boolean", nullable: false, defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "brand_revision_id",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "luthier_revision_id",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "show_brand_verifications",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "show_guitar_verifications",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "normalized_name",
                table: "guitarist_revisions",
                type: "text",
                nullable: true,
                computedColumnSql: "lower(btrim(name))",
                stored: true);

            migrationBuilder.CreateTable(
                name: "guitarist_revision_pending_brands",
                columns: table => new
                {
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    revision_id = table.Column<int>(type: "integer", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revision_pending_brands", x => new { x.guitarist_revision_id, x.revision_id });
                    table.CheckConstraint("ck_guitarist_revision_pending_brands_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarist_revision_pending_brands_brand_revisions_revision_",
                        column: x => x.revision_id,
                        principalTable: "brand_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitarist_revision_pending_brands_guitarist_revisions_guita",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revision_pending_guitars",
                columns: table => new
                {
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    revision_id = table.Column<int>(type: "integer", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revision_pending_guitars", x => new { x.guitarist_revision_id, x.revision_id });
                    table.CheckConstraint("ck_guitarist_revision_pending_guitars_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarist_revision_pending_guitars_guitar_revisions_revisio",
                        column: x => x.revision_id,
                        principalTable: "guitar_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitarist_revision_pending_guitars_guitarist_revisions_guit",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revision_pending_luthiers",
                columns: table => new
                {
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    revision_id = table.Column<int>(type: "integer", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revision_pending_luthiers", x => new { x.guitarist_revision_id, x.revision_id });
                    table.CheckConstraint("ck_guitarist_revision_pending_luthiers_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarist_revision_pending_luthiers_guitarist_revisions_gui",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarist_revision_pending_luthiers_luthier_revisions_revis",
                        column: x => x.revision_id,
                        principalTable: "luthier_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "user_brand_verifications",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    brand_id = table.Column<int>(type: "integer", nullable: false),
                    granted_by_id = table.Column<int>(type: "integer", nullable: true),
                    extended = table.Column<bool>(type: "boolean", nullable: false),
                    granted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_brand_verifications", x => new { x.user_id, x.brand_id });
                    table.ForeignKey(
                        name: "fk_user_brand_verifications_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_user_brand_verifications_users_granted_by_id",
                        column: x => x.granted_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_user_brand_verifications_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "user_guitar_verifications",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    granted_by_id = table.Column<int>(type: "integer", nullable: true),
                    granted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_guitar_verifications", x => new { x.user_id, x.guitar_id });
                    table.ForeignKey(
                        name: "fk_user_guitar_verifications_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_user_guitar_verifications_users_granted_by_id",
                        column: x => x.granted_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_user_guitar_verifications_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "user_guitarist_verifications",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    granted_by_id = table.Column<int>(type: "integer", nullable: true),
                    granted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    linked_account = table.Column<bool>(type: "boolean", nullable: false),
                    ordinary_grant = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_guitarist_verifications", x => new { x.user_id, x.guitarist_id });
                    table.CheckConstraint("ck_guitarist_verification_authority", "linked_account OR ordinary_grant");
                    table.ForeignKey(
                        name: "fk_user_guitarist_verifications_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_user_guitarist_verifications_users_granted_by_id",
                        column: x => x.granted_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_user_guitarist_verifications_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "user_luthier_verifications",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    luthier_id = table.Column<int>(type: "integer", nullable: false),
                    granted_by_id = table.Column<int>(type: "integer", nullable: true),
                    extended = table.Column<bool>(type: "boolean", nullable: false),
                    granted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_luthier_verifications", x => new { x.user_id, x.luthier_id });
                    table.ForeignKey(
                        name: "fk_user_luthier_verifications_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_user_luthier_verifications_users_granted_by_id",
                        column: x => x.granted_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_user_luthier_verifications_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "verification_requests",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    reviewed_by_id = table.Column<int>(type: "integer", nullable: true),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    entity_id = table.Column<int>(type: "integer", nullable: false),
                    entity_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    entity_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    proof = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                    reviewed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_verification_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_verification_requests_users_reviewed_by_id",
                        column: x => x.reviewed_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_verification_requests_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revisions_normalized_name",
                table: "guitarist_revisions",
                column: "normalized_name");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_brand_revision_id",
                table: "guitar_revisions",
                column: "brand_revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_luthier_revision_id",
                table: "guitar_revisions",
                column: "luthier_revision_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitar_revision_brand_target",
                table: "guitar_revisions",
                sql: "brand_id IS NULL OR brand_revision_id IS NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitar_revision_luthier_target",
                table: "guitar_revisions",
                sql: "luthier_id IS NULL OR luthier_revision_id IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revision_pending_brands_revision_id",
                table: "guitarist_revision_pending_brands",
                column: "revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revision_pending_guitars_revision_id",
                table: "guitarist_revision_pending_guitars",
                column: "revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revision_pending_luthiers_revision_id",
                table: "guitarist_revision_pending_luthiers",
                column: "revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_brand_verifications_brand_id",
                table: "user_brand_verifications",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_brand_verifications_granted_by_id",
                table: "user_brand_verifications",
                column: "granted_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_guitar_verifications_granted_by_id",
                table: "user_guitar_verifications",
                column: "granted_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_guitar_verifications_guitar_id",
                table: "user_guitar_verifications",
                column: "guitar_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_guitarist_verifications_granted_by_id",
                table: "user_guitarist_verifications",
                column: "granted_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_guitarist_verifications_guitarist_id",
                table: "user_guitarist_verifications",
                column: "guitarist_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_guitarist_verifications_user_id",
                table: "user_guitarist_verifications",
                column: "user_id",
                unique: true,
                filter: "linked_account");

            migrationBuilder.CreateIndex(
                name: "ux_user_guitarist_verifications_linked_guitarist",
                table: "user_guitarist_verifications",
                column: "guitarist_id",
                unique: true,
                filter: "linked_account");

            migrationBuilder.CreateIndex(
                name: "ix_user_luthier_verifications_granted_by_id",
                table: "user_luthier_verifications",
                column: "granted_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_luthier_verifications_luthier_id",
                table: "user_luthier_verifications",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_verification_requests_reviewed_by_id",
                table: "verification_requests",
                column: "reviewed_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_verification_requests_status_id",
                table: "verification_requests",
                columns: new[] { "status", "id" });

            migrationBuilder.CreateIndex(
                name: "ix_verification_requests_user_id_entity_type_entity_id",
                table: "verification_requests",
                columns: new[] { "user_id", "entity_type", "entity_id" },
                unique: true,
                filter: "status = 'Pending'");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_brand_revisions_brand_revision_id",
                table: "guitar_revisions",
                column: "brand_revision_id",
                principalTable: "brand_revisions",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_luthier_revisions_luthier_revision_id",
                table: "guitar_revisions",
                column: "luthier_revision_id",
                principalTable: "luthier_revisions",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
