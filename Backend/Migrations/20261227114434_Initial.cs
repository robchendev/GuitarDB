using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class Initial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AspNetRoles",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    normalized_name = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    concurrency_stamp = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_asp_net_roles", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUsers",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    username_updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    updated_by_id = table.Column<int>(type: "integer", nullable: true),
                    can_edit = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    can_vote = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    can_review = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    can_post_in_forum = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    count_votes = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    show_guitarist_link = table.Column<bool>(type: "boolean", nullable: false),
                    notify_mentions = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    notify_replies = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    notify_review_comments = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    user_name = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    normalized_user_name = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    normalized_email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    email_confirmed = table.Column<bool>(type: "boolean", nullable: false),
                    password_hash = table.Column<string>(type: "text", nullable: true),
                    security_stamp = table.Column<string>(type: "text", nullable: true),
                    concurrency_stamp = table.Column<string>(type: "text", nullable: true),
                    phone_number = table.Column<string>(type: "text", nullable: true),
                    phone_number_confirmed = table.Column<bool>(type: "boolean", nullable: false),
                    two_factor_enabled = table.Column<bool>(type: "boolean", nullable: false),
                    lockout_end = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    lockout_enabled = table.Column<bool>(type: "boolean", nullable: false),
                    access_failed_count = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_asp_net_users", x => x.id);
                    table.ForeignKey(
                        name: "fk_asp_net_users_asp_net_users_updated_by_id",
                        column: x => x.updated_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "countries",
                columns: table => new
                {
                    id = table.Column<string>(type: "text", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_countries", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "data_protection_keys",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    friendly_name = table.Column<string>(type: "text", nullable: true),
                    xml = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_data_protection_keys", x => x.id);
                });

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
                name: "guitar_body_shapes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_body_shapes", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "guitar_bracing_types",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_bracing_types", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "material_construction_grades",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_material_construction_grades", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "materials",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_materials", x => x.id);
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

            migrationBuilder.CreateTable(
                name: "tutorial_tags",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    is_group_only = table.Column<bool>(type: "boolean", nullable: false),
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
                name: "AspNetRoleClaims",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    role_id = table.Column<int>(type: "integer", nullable: false),
                    claim_type = table.Column<string>(type: "text", nullable: true),
                    claim_value = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_asp_net_role_claims", x => x.id);
                    table.ForeignKey(
                        name: "fk_asp_net_role_claims_asp_net_roles_role_id",
                        column: x => x.role_id,
                        principalTable: "AspNetRoles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserClaims",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    claim_type = table.Column<string>(type: "text", nullable: true),
                    claim_value = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_asp_net_user_claims", x => x.id);
                    table.ForeignKey(
                        name: "fk_asp_net_user_claims_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserLogins",
                columns: table => new
                {
                    login_provider = table.Column<string>(type: "text", nullable: false),
                    provider_key = table.Column<string>(type: "text", nullable: false),
                    provider_display_name = table.Column<string>(type: "text", nullable: true),
                    user_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_asp_net_user_logins", x => new { x.login_provider, x.provider_key });
                    table.ForeignKey(
                        name: "fk_asp_net_user_logins_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserRoles",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    role_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_asp_net_user_roles", x => new { x.user_id, x.role_id });
                    table.ForeignKey(
                        name: "fk_asp_net_user_roles_asp_net_roles_role_id",
                        column: x => x.role_id,
                        principalTable: "AspNetRoles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_asp_net_user_roles_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserTokens",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    login_provider = table.Column<string>(type: "text", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    value = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_asp_net_user_tokens", x => new { x.user_id, x.login_provider, x.name });
                    table.ForeignKey(
                        name: "fk_asp_net_user_tokens_asp_net_users_user_id",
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
                name: "revision_metadatas",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    status = table.Column<int>(type: "integer", nullable: false),
                    parent_revision_id = table.Column<int>(type: "integer", nullable: true),
                    version = table.Column<int>(type: "integer", nullable: true),
                    comment = table.Column<string>(type: "text", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by_id = table.Column<int>(type: "integer", nullable: true),
                    updated_by_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_revision_metadatas", x => x.id);
                    table.ForeignKey(
                        name: "fk_revision_metadatas_revision_metadatas_parent_revision_id",
                        column: x => x.parent_revision_id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_revision_metadatas_users_created_by_id",
                        column: x => x.created_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_revision_metadatas_users_updated_by_id",
                        column: x => x.updated_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tutorials",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by_id = table.Column<int>(type: "integer", nullable: true),
                    source_key = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    source_url = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    source_revision = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    body = table.Column<byte[]>(type: "bytea", nullable: false)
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
                name: "user_sound_profile_preferences",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    is_private = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    tone = table.Column<short>(type: "smallint", nullable: true),
                    sustain = table.Column<short>(type: "smallint", nullable: true),
                    attack = table.Column<short>(type: "smallint", nullable: true),
                    note_separation = table.Column<short>(type: "smallint", nullable: true),
                    overtones = table.Column<short>(type: "smallint", nullable: true),
                    fullness = table.Column<short>(type: "smallint", nullable: true),
                    dynamic_range = table.Column<short>(type: "smallint", nullable: true),
                    acoustic_volume = table.Column<short>(type: "smallint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_sound_profile_preferences", x => x.user_id);
                    table.CheckConstraint("ck_user_sound_profile_preferences_acoustic_volume", "acoustic_volume BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_answered", "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL");
                    table.CheckConstraint("ck_user_sound_profile_preferences_attack", "attack BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_dynamic_range", "dynamic_range BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_fullness", "fullness BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_note_separation", "note_separation BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_overtones", "overtones BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_sustain", "sustain BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_tone", "tone BETWEEN 0 AND 10");
                    table.ForeignKey(
                        name: "fk_user_sound_profile_preferences_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "brands",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_brands", x => x.id);
                    table.ForeignKey(
                        name: "fk_brands_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "guitarists",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(btrim(name))", stored: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true),
                    gender = table.Column<short>(type: "smallint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarists", x => x.id);
                    table.CheckConstraint("ck_guitarists_gender", "gender IN (1, 2, 3)");
                    table.ForeignKey(
                        name: "fk_guitarists_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "luthiers",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_luthiers", x => x.id);
                    table.ForeignKey(
                        name: "fk_luthiers_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id");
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
                name: "tutorial_prerequisites",
                columns: table => new
                {
                    prerequisite_id = table.Column<int>(type: "integer", nullable: false),
                    tutorial_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tutorial_prerequisites", x => new { x.tutorial_id, x.prerequisite_id });
                    table.ForeignKey(
                        name: "fk_tutorial_prerequisites_tutorials_prerequisite_id",
                        column: x => x.prerequisite_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tutorial_prerequisites_tutorials_tutorial_id",
                        column: x => x.tutorial_id,
                        principalTable: "tutorials",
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
                    body = table.Column<byte[]>(type: "bytea", nullable: false)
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
                name: "brand_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_brand_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_brand_revisions_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_brand_revisions_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_brand_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "brands_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    brand_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_brands_websites", x => new { x.brand_id, x.position });
                    table.CheckConstraint("ck_brands_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_brands_websites_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "pickups",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    sensing_technologies = table.Column<int[]>(type: "integer[]", nullable: true),
                    magnetic_coil_construction = table.Column<int>(type: "integer", nullable: true),
                    power_requirement = table.Column<int>(type: "integer", nullable: true),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_pickups", x => x.id);
                    table.ForeignKey(
                        name: "fk_pickups_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "string_sets",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    wrap_material = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    gauge = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_string_sets", x => x.id);
                    table.ForeignKey(
                        name: "fk_string_sets_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "tuner_machine_heads",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tuner_machine_heads", x => x.id);
                    table.ForeignKey(
                        name: "fk_tuner_machine_heads_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                });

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
                name: "guitarist_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true),
                    gender = table.Column<short>(type: "smallint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions", x => x.id);
                    table.CheckConstraint("ck_guitarist_revisions_gender", "gender IN (1, 2, 3)");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarists_brands",
                columns: table => new
                {
                    brand_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_brands", x => new { x.guitarist_id, x.brand_id });
                    table.CheckConstraint("ck_guitarists_brands_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarists_brands_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitarists_brands_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarists_platforms",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    platform = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_platforms", x => new { x.guitarist_id, x.position });
                    table.CheckConstraint("ck_guitarists_platforms_position", "position >= 0 AND position < 100");
                    table.ForeignKey(
                        name: "fk_guitarists_platforms_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarists_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_websites", x => new { x.guitarist_id, x.position });
                    table.CheckConstraint("ck_guitarists_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_guitarists_websites_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarists_luthiers",
                columns: table => new
                {
                    luthier_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_luthiers", x => new { x.guitarist_id, x.luthier_id });
                    table.CheckConstraint("ck_guitarists_luthiers_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarists_luthiers_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarists_luthiers_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "luthier_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    luthier_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_luthier_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_luthier_revisions_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_luthier_revisions_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_luthier_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "luthiers_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    luthier_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_luthiers_websites", x => new { x.luthier_id, x.position });
                    table.CheckConstraint("ck_luthiers_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_luthiers_websites_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tutorial_revision_prerequisites",
                columns: table => new
                {
                    prerequisite_id = table.Column<int>(type: "integer", nullable: false),
                    tutorial_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tutorial_revision_prerequisites", x => new { x.tutorial_revision_id, x.prerequisite_id });
                    table.ForeignKey(
                        name: "fk_tutorial_revision_prerequisites_tutorial_revisions_tutorial",
                        column: x => x.tutorial_revision_id,
                        principalTable: "tutorial_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tutorial_revision_prerequisites_tutorials_prerequisite_id",
                        column: x => x.prerequisite_id,
                        principalTable: "tutorials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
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

            migrationBuilder.CreateTable(
                name: "brand_revisions_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    brand_revision_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_brand_revisions_websites", x => new { x.brand_revision_id, x.position });
                    table.CheckConstraint("ck_brand_revisions_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_brand_revisions_websites_brand_revisions_brand_revision_id",
                        column: x => x.brand_revision_id,
                        principalTable: "brand_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "pickup_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    pickup_id = table.Column<int>(type: "integer", nullable: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    sensing_technologies = table.Column<int[]>(type: "integer[]", nullable: true),
                    magnetic_coil_construction = table.Column<int>(type: "integer", nullable: true),
                    power_requirement = table.Column<int>(type: "integer", nullable: true),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_pickup_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_pickup_revisions_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_pickup_revisions_pickups_pickup_id",
                        column: x => x.pickup_id,
                        principalTable: "pickups",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_pickup_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "string_set_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    string_set_id = table.Column<int>(type: "integer", nullable: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    wrap_material = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    gauge = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_string_set_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_string_set_revisions_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_string_set_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_string_set_revisions_string_sets_string_set_id",
                        column: x => x.string_set_id,
                        principalTable: "string_sets",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "guitars",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guitar_type = table.Column<int>(type: "integer", nullable: false),
                    guitar_bracing_type_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_pin_material_id = table.Column<int>(type: "integer", nullable: true),
                    body_material_id = table.Column<int>(type: "integer", nullable: true),
                    body_construction = table.Column<int>(type: "integer", nullable: true),
                    has_vibrato = table.Column<bool>(type: "boolean", nullable: true),
                    bridge_string_locking = table.Column<bool>(type: "boolean", nullable: true),
                    nut_string_locking = table.Column<bool>(type: "boolean", nullable: true),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    luthier_id = table.Column<int>(type: "integer", nullable: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true),
                    guitar_body_shape_id = table.Column<int>(type: "integer", nullable: true),
                    number_of_strings = table.Column<int>(type: "integer", nullable: true),
                    number_of_frets = table.Column<int>(type: "integer", nullable: true),
                    scale_length = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    string_set_id = table.Column<int>(type: "integer", nullable: true),
                    tuner_machine_head_id = table.Column<int>(type: "integer", nullable: true),
                    is_left_handed = table.Column<bool>(type: "boolean", nullable: true),
                    weight_grams = table.Column<int>(type: "integer", nullable: true),
                    nut_width_mm = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    neck_joint = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_radius_type = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_radius_mm = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    fingerboard_end_radius_mm = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    locking_tuners = table.Column<bool>(type: "boolean", nullable: true),
                    tuner_gear_ratio = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    has_onboard_preamp = table.Column<bool>(type: "boolean", nullable: true),
                    supports_coil_splitting = table.Column<bool>(type: "boolean", nullable: true),
                    supports_coil_tapping = table.Column<bool>(type: "boolean", nullable: true),
                    fingerboard_material_id = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    binding_material_id = table.Column<int>(type: "integer", nullable: true),
                    nut_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    saddle_material_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitars", x => x.id);
                    table.CheckConstraint("ck_acoustic_specifications", "guitar_type IN (1, 2) OR bridge_pin_material_id IS NULL");
                    table.CheckConstraint("ck_back_material", "back_material_id IS NOT NULL OR back_material_construction_grade_id IS NULL");
                    table.CheckConstraint("ck_body_construction", "body_construction IS NULL OR body_construction IN (1, 2)");
                    table.CheckConstraint("ck_bridge_material", "bridge_material_id IS NOT NULL OR bridge_material_construction_grade_id IS NULL");
                    table.CheckConstraint("ck_electric_specifications", "guitar_type IN (3, 4) OR (has_vibrato IS NULL AND bridge_string_locking IS NULL AND nut_string_locking IS NULL)");
                    table.CheckConstraint("ck_fingerboard_end_radius", "fingerboard_end_radius_mm IS NULL OR fingerboard_end_radius_mm > 0");
                    table.CheckConstraint("ck_fingerboard_material", "fingerboard_material_id IS NOT NULL OR fingerboard_material_construction_grade_id IS NULL");
                    table.CheckConstraint("ck_fingerboard_radius", "fingerboard_radius_mm IS NULL OR fingerboard_radius_mm > 0");
                    table.CheckConstraint("ck_fingerboard_radius_type", "fingerboard_radius_type IS NULL OR fingerboard_radius_type BETWEEN 1 AND 3");
                    table.CheckConstraint("ck_guitar_type", "guitar_type BETWEEN 1 AND 4");
                    table.CheckConstraint("ck_hollow_construction", "guitar_type = 4 OR body_construction IS NULL");
                    table.CheckConstraint("ck_neck_joint", "neck_joint IS NULL OR neck_joint BETWEEN 1 AND 5");
                    table.CheckConstraint("ck_neck_material", "neck_material_id IS NOT NULL OR neck_material_construction_grade_id IS NULL");
                    table.CheckConstraint("ck_number_of_frets", "number_of_frets IS NULL OR number_of_frets >= 0");
                    table.CheckConstraint("ck_number_of_strings", "number_of_strings IS NULL OR number_of_strings > 0");
                    table.CheckConstraint("ck_nut_width", "nut_width_mm IS NULL OR nut_width_mm > 0");
                    table.CheckConstraint("ck_required_hollow_construction", "guitar_type <> 4 OR body_construction IS NOT NULL");
                    table.CheckConstraint("ck_resonant_specifications", "guitar_type <> 3 OR (guitar_bracing_type_id IS NULL AND top_material_id IS NULL AND top_material_construction_grade_id IS NULL AND back_material_id IS NULL AND back_material_construction_grade_id IS NULL AND sides_material_id IS NULL AND sides_material_construction_grade_id IS NULL)");
                    table.CheckConstraint("ck_scale_length", "scale_length IS NULL OR scale_length > 0");
                    table.CheckConstraint("ck_sides_material", "sides_material_id IS NOT NULL OR sides_material_construction_grade_id IS NULL");
                    table.CheckConstraint("ck_solid_body_material", "guitar_type = 3 OR body_material_id IS NULL");
                    table.CheckConstraint("ck_top_material", "top_material_id IS NOT NULL OR top_material_construction_grade_id IS NULL");
                    table.CheckConstraint("ck_tuner_gear_ratio", "tuner_gear_ratio IS NULL OR tuner_gear_ratio > 0");
                    table.CheckConstraint("ck_weight_grams", "weight_grams IS NULL OR weight_grams > 0");
                    table.ForeignKey(
                        name: "fk_guitars_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_guitar_body_shapes_guitar_body_shape_id",
                        column: x => x.guitar_body_shape_id,
                        principalTable: "guitar_body_shapes",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_guitar_bracing_types_guitar_bracing_type_id",
                        column: x => x.guitar_bracing_type_id,
                        principalTable: "guitar_bracing_types",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitars_material_construction_grades_back_material_construc",
                        column: x => x.back_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_construction_grades_bridge_material_constr",
                        column: x => x.bridge_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_construction_grades_fingerboard_material_c",
                        column: x => x.fingerboard_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_construction_grades_neck_material_construc",
                        column: x => x.neck_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_construction_grades_sides_material_constru",
                        column: x => x.sides_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_construction_grades_top_material_construct",
                        column: x => x.top_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_back_material_id",
                        column: x => x.back_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_binding_material_id",
                        column: x => x.binding_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_body_material_id",
                        column: x => x.body_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_bridge_material_id",
                        column: x => x.bridge_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_bridge_pin_material_id",
                        column: x => x.bridge_pin_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_fingerboard_material_id",
                        column: x => x.fingerboard_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_neck_material_id",
                        column: x => x.neck_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_nut_material_id",
                        column: x => x.nut_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_saddle_material_id",
                        column: x => x.saddle_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_sides_material_id",
                        column: x => x.sides_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_materials_top_material_id",
                        column: x => x.top_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_string_sets_string_set_id",
                        column: x => x.string_set_id,
                        principalTable: "string_sets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_tuner_machine_heads_tuner_machine_head_id",
                        column: x => x.tuner_machine_head_id,
                        principalTable: "tuner_machine_heads",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "tuner_machine_head_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    tuner_machine_head_id = table.Column<int>(type: "integer", nullable: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_tuner_machine_head_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_tuner_machine_head_revisions_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_tuner_machine_head_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tuner_machine_head_revisions_tuner_machine_heads_tuner_mach",
                        column: x => x.tuner_machine_head_id,
                        principalTable: "tuner_machine_heads",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revisions_brands",
                columns: table => new
                {
                    brand_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_brands", x => new { x.guitarist_revision_id, x.brand_id });
                    table.CheckConstraint("ck_guitarist_revisions_brands_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_brands_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_brands_guitarist_revisions_guitarist_re",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revisions_luthiers",
                columns: table => new
                {
                    luthier_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_luthiers", x => new { x.guitarist_revision_id, x.luthier_id });
                    table.CheckConstraint("ck_guitarist_revisions_luthiers_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_luthiers_guitarist_revisions_guitarist_",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_luthiers_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revisions_platforms",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    platform = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_platforms", x => new { x.guitarist_revision_id, x.position });
                    table.CheckConstraint("ck_guitarist_revisions_platforms_position", "position >= 0 AND position < 100");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_platforms_guitarist_revisions_guitarist",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revisions_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_websites", x => new { x.guitarist_revision_id, x.position });
                    table.CheckConstraint("ck_guitarist_revisions_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_websites_guitarist_revisions_guitarist_",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "luthier_revisions_websites",
                columns: table => new
                {
                    position = table.Column<int>(type: "integer", nullable: false),
                    luthier_revision_id = table.Column<int>(type: "integer", nullable: false),
                    url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_luthier_revisions_websites", x => new { x.luthier_revision_id, x.position });
                    table.CheckConstraint("ck_luthier_revisions_websites_position", "position >= 0 AND position < 10");
                    table.ForeignKey(
                        name: "fk_luthier_revisions_websites_luthier_revisions_luthier_revisi",
                        column: x => x.luthier_revision_id,
                        principalTable: "luthier_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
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
                name: "guitar_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    guitar_id = table.Column<int>(type: "integer", nullable: true),
                    guitar_type = table.Column<int>(type: "integer", nullable: false),
                    guitar_bracing_type_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_pin_material_id = table.Column<int>(type: "integer", nullable: true),
                    body_construction = table.Column<int>(type: "integer", nullable: true),
                    has_vibrato = table.Column<bool>(type: "boolean", nullable: true),
                    bridge_string_locking = table.Column<bool>(type: "boolean", nullable: true),
                    nut_string_locking = table.Column<bool>(type: "boolean", nullable: true),
                    body_material_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    luthier_id = table.Column<int>(type: "integer", nullable: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true),
                    guitar_body_shape_id = table.Column<int>(type: "integer", nullable: true),
                    number_of_strings = table.Column<int>(type: "integer", nullable: true),
                    number_of_frets = table.Column<int>(type: "integer", nullable: true),
                    scale_length = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    string_set_id = table.Column<int>(type: "integer", nullable: true),
                    tuner_machine_head_id = table.Column<int>(type: "integer", nullable: true),
                    is_left_handed = table.Column<bool>(type: "boolean", nullable: true),
                    weight_grams = table.Column<int>(type: "integer", nullable: true),
                    nut_width_mm = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    neck_joint = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_radius_type = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_radius_mm = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    fingerboard_end_radius_mm = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    locking_tuners = table.Column<bool>(type: "boolean", nullable: true),
                    tuner_gear_ratio = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    has_onboard_preamp = table.Column<bool>(type: "boolean", nullable: true),
                    supports_coil_splitting = table.Column<bool>(type: "boolean", nullable: true),
                    supports_coil_tapping = table.Column<bool>(type: "boolean", nullable: true),
                    fingerboard_material_id = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    binding_material_id = table.Column<int>(type: "integer", nullable: true),
                    nut_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    saddle_material_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_revisions", x => x.id);
                    table.CheckConstraint("ck_acoustic_specifications", "guitar_type IN (1, 2) OR bridge_pin_material_id IS NULL");
                    table.CheckConstraint("ck_body_construction", "body_construction IS NULL OR body_construction IN (1, 2)");
                    table.CheckConstraint("ck_electric_specifications", "guitar_type IN (3, 4) OR (has_vibrato IS NULL AND bridge_string_locking IS NULL AND nut_string_locking IS NULL)");
                    table.CheckConstraint("ck_fingerboard_end_radius", "fingerboard_end_radius_mm IS NULL OR fingerboard_end_radius_mm > 0");
                    table.CheckConstraint("ck_fingerboard_radius", "fingerboard_radius_mm IS NULL OR fingerboard_radius_mm > 0");
                    table.CheckConstraint("ck_fingerboard_radius_type", "fingerboard_radius_type IS NULL OR fingerboard_radius_type BETWEEN 1 AND 3");
                    table.CheckConstraint("ck_guitar_type", "guitar_type BETWEEN 1 AND 4");
                    table.CheckConstraint("ck_hollow_construction", "guitar_type = 4 OR body_construction IS NULL");
                    table.CheckConstraint("ck_neck_joint", "neck_joint IS NULL OR neck_joint BETWEEN 1 AND 5");
                    table.CheckConstraint("ck_number_of_frets", "number_of_frets IS NULL OR number_of_frets >= 0");
                    table.CheckConstraint("ck_number_of_strings", "number_of_strings IS NULL OR number_of_strings > 0");
                    table.CheckConstraint("ck_nut_width", "nut_width_mm IS NULL OR nut_width_mm > 0");
                    table.CheckConstraint("ck_resonant_specifications", "guitar_type <> 3 OR (guitar_bracing_type_id IS NULL AND top_material_id IS NULL AND top_material_construction_grade_id IS NULL AND back_material_id IS NULL AND back_material_construction_grade_id IS NULL AND sides_material_id IS NULL AND sides_material_construction_grade_id IS NULL)");
                    table.CheckConstraint("ck_scale_length", "scale_length IS NULL OR scale_length > 0");
                    table.CheckConstraint("ck_solid_body_material", "guitar_type = 3 OR body_material_id IS NULL");
                    table.CheckConstraint("ck_tuner_gear_ratio", "tuner_gear_ratio IS NULL OR tuner_gear_ratio > 0");
                    table.CheckConstraint("ck_weight_grams", "weight_grams IS NULL OR weight_grams > 0");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_brands_brand_id",
                        column: x => x.brand_id,
                        principalTable: "brands",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_countries_country_id",
                        column: x => x.country_id,
                        principalTable: "countries",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_guitar_body_shapes_guitar_body_shape_id",
                        column: x => x.guitar_body_shape_id,
                        principalTable: "guitar_body_shapes",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_guitar_bracing_types_guitar_bracing_type_id",
                        column: x => x.guitar_bracing_type_id,
                        principalTable: "guitar_bracing_types",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_guitar_revisions_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_construction_grades_back_material",
                        column: x => x.back_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_construction_grades_bridge_materi",
                        column: x => x.bridge_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_construction_grades_fingerboard_m",
                        column: x => x.fingerboard_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_construction_grades_neck_material",
                        column: x => x.neck_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_construction_grades_sides_materia",
                        column: x => x.sides_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_construction_grades_top_material_",
                        column: x => x.top_material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_back_material_id",
                        column: x => x.back_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_binding_material_id",
                        column: x => x.binding_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_body_material_id",
                        column: x => x.body_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_bridge_material_id",
                        column: x => x.bridge_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_bridge_pin_material_id",
                        column: x => x.bridge_pin_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_fingerboard_material_id",
                        column: x => x.fingerboard_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_neck_material_id",
                        column: x => x.neck_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_nut_material_id",
                        column: x => x.nut_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_saddle_material_id",
                        column: x => x.saddle_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_sides_material_id",
                        column: x => x.sides_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_materials_top_material_id",
                        column: x => x.top_material_id,
                        principalTable: "materials",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitar_revisions_string_sets_string_set_id",
                        column: x => x.string_set_id,
                        principalTable: "string_sets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_tuner_machine_heads_tuner_machine_head_id",
                        column: x => x.tuner_machine_head_id,
                        principalTable: "tuner_machine_heads",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "guitar_sound_profile_summaries",
                columns: table => new
                {
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    public_vote_count = table.Column<int>(type: "integer", nullable: false),
                    tone_count = table.Column<int>(type: "integer", nullable: false),
                    tone_average = table.Column<double>(type: "double precision", nullable: true),
                    tone_median = table.Column<double>(type: "double precision", nullable: true),
                    sustain_count = table.Column<int>(type: "integer", nullable: false),
                    sustain_average = table.Column<double>(type: "double precision", nullable: true),
                    sustain_median = table.Column<double>(type: "double precision", nullable: true),
                    attack_count = table.Column<int>(type: "integer", nullable: false),
                    attack_average = table.Column<double>(type: "double precision", nullable: true),
                    attack_median = table.Column<double>(type: "double precision", nullable: true),
                    note_separation_count = table.Column<int>(type: "integer", nullable: false),
                    note_separation_average = table.Column<double>(type: "double precision", nullable: true),
                    note_separation_median = table.Column<double>(type: "double precision", nullable: true),
                    overtones_count = table.Column<int>(type: "integer", nullable: false),
                    overtones_average = table.Column<double>(type: "double precision", nullable: true),
                    overtones_median = table.Column<double>(type: "double precision", nullable: true),
                    fullness_count = table.Column<int>(type: "integer", nullable: false),
                    fullness_average = table.Column<double>(type: "double precision", nullable: true),
                    fullness_median = table.Column<double>(type: "double precision", nullable: true),
                    dynamic_range_count = table.Column<int>(type: "integer", nullable: false),
                    dynamic_range_average = table.Column<double>(type: "double precision", nullable: true),
                    dynamic_range_median = table.Column<double>(type: "double precision", nullable: true),
                    acoustic_volume_count = table.Column<int>(type: "integer", nullable: false),
                    acoustic_volume_average = table.Column<double>(type: "double precision", nullable: true),
                    acoustic_volume_median = table.Column<double>(type: "double precision", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_sound_profile_summaries", x => x.guitar_id);
                    table.ForeignKey(
                        name: "fk_guitar_sound_profile_summaries_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revisions_guitars",
                columns: table => new
                {
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    primary_owner_id = table.Column<int>(type: "integer", nullable: true, computedColumnSql: "CASE WHEN is_primary THEN guitarist_revision_id END", stored: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_guitars", x => new { x.guitarist_revision_id, x.guitar_id });
                    table.CheckConstraint("ck_guitarist_revisions_guitars_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_guitars_guitarist_revisions_guitarist_r",
                        column: x => x.guitarist_revision_id,
                        principalTable: "guitarist_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarist_revisions_guitars_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "guitarists_guitars",
                columns: table => new
                {
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    primary_owner_id = table.Column<int>(type: "integer", nullable: true, computedColumnSql: "CASE WHEN is_primary THEN guitarist_id END", stored: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_guitars", x => new { x.guitarist_id, x.guitar_id });
                    table.CheckConstraint("ck_guitarists_guitars_dates", "start_date <= end_date");
                    table.ForeignKey(
                        name: "fk_guitarists_guitars_guitarists_guitarist_id",
                        column: x => x.guitarist_id,
                        principalTable: "guitarists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitarists_guitars_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "guitars_pickups",
                columns: table => new
                {
                    ordinal = table.Column<int>(type: "integer", nullable: false),
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    pickup_id = table.Column<int>(type: "integer", nullable: true),
                    pickup_text = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    position = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitars_pickups", x => new { x.guitar_id, x.ordinal });
                    table.CheckConstraint("ck_pickup_identity", "(pickup_id IS NOT NULL AND pickup_text IS NULL) OR (pickup_id IS NULL AND pickup_text IS NOT NULL AND length(btrim(pickup_text)) > 0)");
                    table.CheckConstraint("ck_pickup_ordinal", "ordinal >= 0");
                    table.CheckConstraint("ck_pickup_position", "position IS NULL OR position BETWEEN 1 AND 8");
                    table.ForeignKey(
                        name: "fk_guitars_pickups_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitars_pickups_pickups_pickup_id",
                        column: x => x.pickup_id,
                        principalTable: "pickups",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "sound_profile_votes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    tone = table.Column<short>(type: "smallint", nullable: true),
                    sustain = table.Column<short>(type: "smallint", nullable: true),
                    attack = table.Column<short>(type: "smallint", nullable: true),
                    note_separation = table.Column<short>(type: "smallint", nullable: true),
                    overtones = table.Column<short>(type: "smallint", nullable: true),
                    fullness = table.Column<short>(type: "smallint", nullable: true),
                    dynamic_range = table.Column<short>(type: "smallint", nullable: true),
                    acoustic_volume = table.Column<short>(type: "smallint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_sound_profile_votes", x => x.id);
                    table.CheckConstraint("ck_sound_profile_votes_acoustic_volume", "acoustic_volume BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_sound_profile_votes_answered", "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL");
                    table.CheckConstraint("ck_sound_profile_votes_attack", "attack BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_sound_profile_votes_dynamic_range", "dynamic_range BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_sound_profile_votes_fullness", "fullness BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_sound_profile_votes_note_separation", "note_separation BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_sound_profile_votes_overtones", "overtones BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_sound_profile_votes_sustain", "sustain BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_sound_profile_votes_tone", "tone BETWEEN 0 AND 10");
                    table.ForeignKey(
                        name: "fk_sound_profile_votes_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_sound_profile_votes_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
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
                name: "guitar_revisions_pickups",
                columns: table => new
                {
                    ordinal = table.Column<int>(type: "integer", nullable: false),
                    guitar_revision_id = table.Column<int>(type: "integer", nullable: false),
                    pickup_id = table.Column<int>(type: "integer", nullable: true),
                    pickup_text = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    position = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_revisions_pickups", x => new { x.guitar_revision_id, x.ordinal });
                    table.CheckConstraint("ck_pickup_identity", "(pickup_id IS NOT NULL AND pickup_text IS NULL) OR (pickup_id IS NULL AND pickup_text IS NOT NULL AND length(btrim(pickup_text)) > 0)");
                    table.CheckConstraint("ck_pickup_ordinal", "ordinal >= 0");
                    table.CheckConstraint("ck_pickup_position", "position IS NULL OR position BETWEEN 1 AND 8");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_pickups_guitar_revisions_guitar_revision_id",
                        column: x => x.guitar_revision_id,
                        principalTable: "guitar_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_guitar_revisions_pickups_pickups_pickup_id",
                        column: x => x.pickup_id,
                        principalTable: "pickups",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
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

            migrationBuilder.InsertData(
                table: "moderation_settings",
                columns: new[] { "id", "editing_paused", "reviews_paused" },
                values: new object[] { 1, false, false });

            migrationBuilder.CreateIndex(
                name: "ix_asp_net_role_claims_role_id",
                table: "AspNetRoleClaims",
                column: "role_id");

            migrationBuilder.CreateIndex(
                name: "RoleNameIndex",
                table: "AspNetRoles",
                column: "normalized_name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_asp_net_user_claims_user_id",
                table: "AspNetUserClaims",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_asp_net_user_logins_user_id",
                table: "AspNetUserLogins",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_asp_net_user_roles_role_id",
                table: "AspNetUserRoles",
                column: "role_id");

            migrationBuilder.CreateIndex(
                name: "EmailIndex",
                table: "AspNetUsers",
                column: "normalized_email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_asp_net_users_updated_by_id",
                table: "AspNetUsers",
                column: "updated_by_id");

            migrationBuilder.CreateIndex(
                name: "UserNameIndex",
                table: "AspNetUsers",
                column: "normalized_user_name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_brand_revisions_brand_id",
                table: "brand_revisions",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_brand_revisions_country_id",
                table: "brand_revisions",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_brands_country_id",
                table: "brands",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_brands_normalized_name_country_id",
                table: "brands",
                columns: new[] { "normalized_name", "country_id" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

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
                name: "ix_guitar_revisions_back_material_construction_grade_id",
                table: "guitar_revisions",
                column: "back_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_back_material_id",
                table: "guitar_revisions",
                column: "back_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_binding_material_id",
                table: "guitar_revisions",
                column: "binding_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_body_material_id",
                table: "guitar_revisions",
                column: "body_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_brand_id",
                table: "guitar_revisions",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_bridge_material_construction_grade_id",
                table: "guitar_revisions",
                column: "bridge_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_bridge_material_id",
                table: "guitar_revisions",
                column: "bridge_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_bridge_pin_material_id",
                table: "guitar_revisions",
                column: "bridge_pin_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_country_id",
                table: "guitar_revisions",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_fingerboard_material_construction_grade_id",
                table: "guitar_revisions",
                column: "fingerboard_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_fingerboard_material_id",
                table: "guitar_revisions",
                column: "fingerboard_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_guitar_body_shape_id",
                table: "guitar_revisions",
                column: "guitar_body_shape_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_guitar_bracing_type_id",
                table: "guitar_revisions",
                column: "guitar_bracing_type_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_guitar_id",
                table: "guitar_revisions",
                column: "guitar_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_luthier_id",
                table: "guitar_revisions",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_neck_material_construction_grade_id",
                table: "guitar_revisions",
                column: "neck_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_neck_material_id",
                table: "guitar_revisions",
                column: "neck_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_nut_material_id",
                table: "guitar_revisions",
                column: "nut_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_saddle_material_id",
                table: "guitar_revisions",
                column: "saddle_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_sides_material_construction_grade_id",
                table: "guitar_revisions",
                column: "sides_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_sides_material_id",
                table: "guitar_revisions",
                column: "sides_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_string_set_id",
                table: "guitar_revisions",
                column: "string_set_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_top_material_construction_grade_id",
                table: "guitar_revisions",
                column: "top_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_top_material_id",
                table: "guitar_revisions",
                column: "top_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_tuner_machine_head_id",
                table: "guitar_revisions",
                column: "tuner_machine_head_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_pickups_pickup_id",
                table: "guitar_revisions_pickups",
                column: "pickup_id");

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
                name: "ix_guitarist_revisions_country_id",
                table: "guitarist_revisions",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revisions_guitarist_id",
                table: "guitarist_revisions",
                column: "guitarist_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revisions_brands_brand_id",
                table: "guitarist_revisions_brands",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revisions_guitars_guitar_id",
                table: "guitarist_revisions_guitars",
                column: "guitar_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revisions_luthiers_luthier_id",
                table: "guitarist_revisions_luthiers",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarists_country_id",
                table: "guitarists",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarists_normalized_name",
                table: "guitarists",
                column: "normalized_name");

            migrationBuilder.CreateIndex(
                name: "ix_guitarists_brands_brand_id",
                table: "guitarists_brands",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarists_guitars_guitar_id",
                table: "guitarists_guitars",
                column: "guitar_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarists_luthiers_luthier_id",
                table: "guitarists_luthiers",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_back_material_construction_grade_id",
                table: "guitars",
                column: "back_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_back_material_id",
                table: "guitars",
                column: "back_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_binding_material_id",
                table: "guitars",
                column: "binding_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_body_material_id",
                table: "guitars",
                column: "body_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_brand_id",
                table: "guitars",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_bridge_material_construction_grade_id",
                table: "guitars",
                column: "bridge_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_bridge_material_id",
                table: "guitars",
                column: "bridge_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_bridge_pin_material_id",
                table: "guitars",
                column: "bridge_pin_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_country_id",
                table: "guitars",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_fingerboard_material_construction_grade_id",
                table: "guitars",
                column: "fingerboard_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_fingerboard_material_id",
                table: "guitars",
                column: "fingerboard_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_guitar_body_shape_id",
                table: "guitars",
                column: "guitar_body_shape_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_guitar_bracing_type_id",
                table: "guitars",
                column: "guitar_bracing_type_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_luthier_id",
                table: "guitars",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_neck_material_construction_grade_id",
                table: "guitars",
                column: "neck_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_neck_material_id",
                table: "guitars",
                column: "neck_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_normalized_name_brand_id",
                table: "guitars",
                columns: new[] { "normalized_name", "brand_id" },
                unique: true,
                filter: "brand_id IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_normalized_name_luthier_id",
                table: "guitars",
                columns: new[] { "normalized_name", "luthier_id" },
                unique: true,
                filter: "brand_id IS NULL")
                .Annotation("Npgsql:NullsDistinct", false);

            migrationBuilder.CreateIndex(
                name: "ix_guitars_nut_material_id",
                table: "guitars",
                column: "nut_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_saddle_material_id",
                table: "guitars",
                column: "saddle_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_sides_material_construction_grade_id",
                table: "guitars",
                column: "sides_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_sides_material_id",
                table: "guitars",
                column: "sides_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_string_set_id",
                table: "guitars",
                column: "string_set_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_top_material_construction_grade_id",
                table: "guitars",
                column: "top_material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_top_material_id",
                table: "guitars",
                column: "top_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_tuner_machine_head_id",
                table: "guitars",
                column: "tuner_machine_head_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_pickups_pickup_id",
                table: "guitars_pickups",
                column: "pickup_id");

            migrationBuilder.CreateIndex(
                name: "ix_luthier_revisions_country_id",
                table: "luthier_revisions",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_luthier_revisions_luthier_id",
                table: "luthier_revisions",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_luthiers_country_id",
                table: "luthiers",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_luthiers_normalized_name_country_id",
                table: "luthiers",
                columns: new[] { "normalized_name", "country_id" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

            migrationBuilder.CreateIndex(
                name: "ix_moderation_audits_actor_id",
                table: "moderation_audits",
                column: "actor_id");

            migrationBuilder.CreateIndex(
                name: "ix_pickup_revisions_brand_id",
                table: "pickup_revisions",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_pickup_revisions_pickup_id",
                table: "pickup_revisions",
                column: "pickup_id");

            migrationBuilder.CreateIndex(
                name: "ix_pickups_brand_id_normalized_name",
                table: "pickups",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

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

            migrationBuilder.CreateIndex(
                name: "ix_revision_metadatas_created_by_id",
                table: "revision_metadatas",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_revision_metadatas_parent_revision_id",
                table: "revision_metadatas",
                column: "parent_revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_revision_metadatas_status",
                table: "revision_metadatas",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "ix_revision_metadatas_updated_by_id",
                table: "revision_metadatas",
                column: "updated_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_revision_metadatas_version",
                table: "revision_metadatas",
                column: "version");

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_guitar_id_user_id",
                table: "sound_profile_votes",
                columns: new[] { "guitar_id", "user_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_user_id",
                table: "sound_profile_votes",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_string_set_revisions_brand_id",
                table: "string_set_revisions",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_string_set_revisions_string_set_id",
                table: "string_set_revisions",
                column: "string_set_id");

            migrationBuilder.CreateIndex(
                name: "ix_string_sets_brand_id_normalized_name",
                table: "string_sets",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

            migrationBuilder.CreateIndex(
                name: "ix_tuner_machine_head_revisions_brand_id",
                table: "tuner_machine_head_revisions",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_tuner_machine_head_revisions_tuner_machine_head_id",
                table: "tuner_machine_head_revisions",
                column: "tuner_machine_head_id");

            migrationBuilder.CreateIndex(
                name: "ix_tuner_machine_heads_brand_id_normalized_name",
                table: "tuner_machine_heads",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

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
                name: "ix_tutorial_prerequisites_prerequisite_id",
                table: "tutorial_prerequisites",
                column: "prerequisite_id");

            migrationBuilder.CreateIndex(
                name: "ix_tutorial_revision_prerequisites_prerequisite_id",
                table: "tutorial_revision_prerequisites",
                column: "prerequisite_id");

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

            migrationBuilder.Sql("""
                ALTER TABLE guitarists_guitars
                ADD CONSTRAINT uq_guitarists_guitars_primary
                UNIQUE (primary_owner_id) DEFERRABLE INITIALLY DEFERRED;
                ALTER TABLE guitarist_revisions_guitars
                ADD CONSTRAINT uq_guitarist_revisions_guitars_primary
                UNIQUE (primary_owner_id) DEFERRABLE INITIALLY DEFERRED;

                CREATE FUNCTION public.refresh_guitar_sound_profile_summaries(affected_guitar_ids integer[])
                RETURNS void LANGUAGE plpgsql VOLATILE AS $$
                BEGIN
                    PERFORM id FROM public.guitars
                    WHERE id = ANY(affected_guitar_ids)
                    ORDER BY id FOR NO KEY UPDATE;

                    INSERT INTO public.guitar_sound_profile_summaries (
                        guitar_id, public_vote_count,
                        tone_count, tone_average, tone_median,
                        sustain_count, sustain_average, sustain_median,
                        attack_count, attack_average, attack_median,
                        note_separation_count, note_separation_average, note_separation_median,
                        overtones_count, overtones_average, overtones_median,
                        fullness_count, fullness_average, fullness_median,
                        dynamic_range_count, dynamic_range_average, dynamic_range_median,
                        acoustic_volume_count, acoustic_volume_average, acoustic_volume_median
                    )
                    SELECT guitar.id, count(vote.id)::integer,
                        count(vote.tone)::integer, avg(vote.tone::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.tone::double precision),
                        count(vote.sustain)::integer, avg(vote.sustain::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.sustain::double precision),
                        count(vote.attack)::integer, avg(vote.attack::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.attack::double precision),
                        count(vote.note_separation)::integer, avg(vote.note_separation::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.note_separation::double precision),
                        count(vote.overtones)::integer, avg(vote.overtones::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.overtones::double precision),
                        count(vote.fullness)::integer, avg(vote.fullness::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.fullness::double precision),
                        count(vote.dynamic_range)::integer, avg(vote.dynamic_range::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.dynamic_range::double precision),
                        count(vote.acoustic_volume)::integer, avg(vote.acoustic_volume::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.acoustic_volume::double precision)
                    FROM public.guitars guitar
                    LEFT JOIN public.sound_profile_votes vote ON vote.guitar_id = guitar.id
                        AND EXISTS (SELECT 1 FROM public."AspNetUsers" voter WHERE voter.id = vote.user_id AND voter.count_votes)
                    WHERE guitar.id = ANY(affected_guitar_ids)
                    GROUP BY guitar.id
                    ON CONFLICT (guitar_id) DO UPDATE SET
                        public_vote_count = EXCLUDED.public_vote_count,
                        tone_count = EXCLUDED.tone_count, tone_average = EXCLUDED.tone_average, tone_median = EXCLUDED.tone_median,
                        sustain_count = EXCLUDED.sustain_count, sustain_average = EXCLUDED.sustain_average, sustain_median = EXCLUDED.sustain_median,
                        attack_count = EXCLUDED.attack_count, attack_average = EXCLUDED.attack_average, attack_median = EXCLUDED.attack_median,
                        note_separation_count = EXCLUDED.note_separation_count, note_separation_average = EXCLUDED.note_separation_average, note_separation_median = EXCLUDED.note_separation_median,
                        overtones_count = EXCLUDED.overtones_count, overtones_average = EXCLUDED.overtones_average, overtones_median = EXCLUDED.overtones_median,
                        fullness_count = EXCLUDED.fullness_count, fullness_average = EXCLUDED.fullness_average, fullness_median = EXCLUDED.fullness_median,
                        dynamic_range_count = EXCLUDED.dynamic_range_count, dynamic_range_average = EXCLUDED.dynamic_range_average, dynamic_range_median = EXCLUDED.dynamic_range_median,
                        acoustic_volume_count = EXCLUDED.acoustic_volume_count, acoustic_volume_average = EXCLUDED.acoustic_volume_average, acoustic_volume_median = EXCLUDED.acoustic_volume_median;
                END;
                $$;

                CREATE FUNCTION public.sound_profile_votes_refresh_summaries()
                RETURNS trigger LANGUAGE plpgsql VOLATILE AS $$
                DECLARE affected_ids integer[];
                BEGIN
                    IF TG_OP = 'INSERT' THEN
                        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id) INTO affected_ids FROM new_votes;
                    ELSIF TG_OP = 'DELETE' THEN
                        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id) INTO affected_ids FROM old_votes;
                    ELSE
                        SELECT array_agg(guitar_id ORDER BY guitar_id) INTO affected_ids
                        FROM (SELECT guitar_id FROM new_votes UNION SELECT guitar_id FROM old_votes) changed;
                    END IF;
                    PERFORM public.refresh_guitar_sound_profile_summaries(affected_ids);
                    RETURN NULL;
                END;
                $$;

                CREATE TRIGGER sound_profile_votes_insert_summaries
                AFTER INSERT ON public.sound_profile_votes REFERENCING NEW TABLE AS new_votes
                FOR EACH STATEMENT EXECUTE FUNCTION public.sound_profile_votes_refresh_summaries();
                CREATE TRIGGER sound_profile_votes_update_summaries
                AFTER UPDATE ON public.sound_profile_votes REFERENCING OLD TABLE AS old_votes NEW TABLE AS new_votes
                FOR EACH STATEMENT EXECUTE FUNCTION public.sound_profile_votes_refresh_summaries();
                CREATE TRIGGER sound_profile_votes_delete_summaries
                AFTER DELETE ON public.sound_profile_votes REFERENCING OLD TABLE AS old_votes
                FOR EACH STATEMENT EXECUTE FUNCTION public.sound_profile_votes_refresh_summaries();

                SELECT public.refresh_guitar_sound_profile_summaries(ARRAY(SELECT id FROM public.guitars ORDER BY id));
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DROP TRIGGER sound_profile_votes_insert_summaries ON public.sound_profile_votes;
                DROP TRIGGER sound_profile_votes_update_summaries ON public.sound_profile_votes;
                DROP TRIGGER sound_profile_votes_delete_summaries ON public.sound_profile_votes;
                DROP FUNCTION public.sound_profile_votes_refresh_summaries();
                DROP FUNCTION public.refresh_guitar_sound_profile_summaries(integer[]);
                """);
            migrationBuilder.DropTable(
                name: "AspNetRoleClaims");

            migrationBuilder.DropTable(
                name: "AspNetUserClaims");

            migrationBuilder.DropTable(
                name: "AspNetUserLogins");

            migrationBuilder.DropTable(
                name: "AspNetUserRoles");

            migrationBuilder.DropTable(
                name: "AspNetUserTokens");

            migrationBuilder.DropTable(
                name: "brand_revisions_websites");

            migrationBuilder.DropTable(
                name: "brands_websites");

            migrationBuilder.DropTable(
                name: "data_protection_keys");

            migrationBuilder.DropTable(
                name: "discussion_follows");

            migrationBuilder.DropTable(
                name: "discussion_notifications");

            migrationBuilder.DropTable(
                name: "guitar_revisions_pickups");

            migrationBuilder.DropTable(
                name: "guitar_sound_profile_summaries");

            migrationBuilder.DropTable(
                name: "guitarist_account_links");

            migrationBuilder.DropTable(
                name: "guitarist_link_requests");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_brands");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_guitars");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_luthiers");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_platforms");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_websites");

            migrationBuilder.DropTable(
                name: "guitarists_brands");

            migrationBuilder.DropTable(
                name: "guitarists_guitars");

            migrationBuilder.DropTable(
                name: "guitarists_luthiers");

            migrationBuilder.DropTable(
                name: "guitarists_platforms");

            migrationBuilder.DropTable(
                name: "guitarists_websites");

            migrationBuilder.DropTable(
                name: "guitars_pickups");

            migrationBuilder.DropTable(
                name: "luthier_revisions_websites");

            migrationBuilder.DropTable(
                name: "luthiers_websites");

            migrationBuilder.DropTable(
                name: "moderation_audits");

            migrationBuilder.DropTable(
                name: "moderation_settings");

            migrationBuilder.DropTable(
                name: "pickup_revisions");

            migrationBuilder.DropTable(
                name: "sound_profile_votes");

            migrationBuilder.DropTable(
                name: "string_set_revisions");

            migrationBuilder.DropTable(
                name: "tuner_machine_head_revisions");

            migrationBuilder.DropTable(
                name: "tutorial_import_records");

            migrationBuilder.DropTable(
                name: "tutorial_likes");

            migrationBuilder.DropTable(
                name: "tutorial_prerequisites");

            migrationBuilder.DropTable(
                name: "tutorial_revision_prerequisites");

            migrationBuilder.DropTable(
                name: "tutorial_revision_tags");

            migrationBuilder.DropTable(
                name: "tutorial_tag_links");

            migrationBuilder.DropTable(
                name: "user_sound_profile_preferences");

            migrationBuilder.DropTable(
                name: "AspNetRoles");

            migrationBuilder.DropTable(
                name: "brand_revisions");

            migrationBuilder.DropTable(
                name: "forum_posts");

            migrationBuilder.DropTable(
                name: "review_comments");

            migrationBuilder.DropTable(
                name: "guitar_revisions");

            migrationBuilder.DropTable(
                name: "guitarist_revisions");

            migrationBuilder.DropTable(
                name: "luthier_revisions");

            migrationBuilder.DropTable(
                name: "pickups");

            migrationBuilder.DropTable(
                name: "tutorial_revisions");

            migrationBuilder.DropTable(
                name: "tutorial_tags");

            migrationBuilder.DropTable(
                name: "forum_threads");

            migrationBuilder.DropTable(
                name: "guitar_reviews");

            migrationBuilder.DropTable(
                name: "guitarists");

            migrationBuilder.DropTable(
                name: "revision_metadatas");

            migrationBuilder.DropTable(
                name: "tutorials");

            migrationBuilder.DropTable(
                name: "guitars");

            migrationBuilder.DropTable(
                name: "AspNetUsers");

            migrationBuilder.DropTable(
                name: "guitar_body_shapes");

            migrationBuilder.DropTable(
                name: "guitar_bracing_types");

            migrationBuilder.DropTable(
                name: "luthiers");

            migrationBuilder.DropTable(
                name: "material_construction_grades");

            migrationBuilder.DropTable(
                name: "materials");

            migrationBuilder.DropTable(
                name: "string_sets");

            migrationBuilder.DropTable(
                name: "tuner_machine_heads");

            migrationBuilder.DropTable(
                name: "brands");

            migrationBuilder.DropTable(
                name: "countries");
        }
    }
}
