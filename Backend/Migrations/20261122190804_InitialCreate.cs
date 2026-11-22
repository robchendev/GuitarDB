using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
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
                name: "guitar_types",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_types", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "material_constructions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_material_constructions", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "material_grades",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_material_grades", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "materials",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_materials", x => x.id);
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
                name: "brands",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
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
                name: "user_brand_verifications",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    brand_id = table.Column<int>(type: "integer", nullable: false),
                    extended = table.Column<bool>(type: "boolean", nullable: false),
                    granted_by_id = table.Column<int>(type: "integer", nullable: true),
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
                name: "guitarist_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: true),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(btrim(name))", stored: true),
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
                    guitarist_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_brands", x => new { x.guitarist_id, x.brand_id });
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
                name: "user_guitarist_verifications",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false),
                    granted_by_id = table.Column<int>(type: "integer", nullable: true),
                    granted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_guitarist_verifications", x => new { x.user_id, x.guitarist_id });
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
                name: "guitarists_luthiers",
                columns: table => new
                {
                    luthier_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_luthiers", x => new { x.guitarist_id, x.luthier_id });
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
                name: "guitars",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    luthier_id = table.Column<int>(type: "integer", nullable: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true),
                    guitar_type_id = table.Column<int>(type: "integer", nullable: true),
                    guitar_body_shape_id = table.Column<int>(type: "integer", nullable: true),
                    guitar_bracing_type_id = table.Column<int>(type: "integer", nullable: true),
                    number_of_strings = table.Column<int>(type: "integer", nullable: true),
                    number_of_frets = table.Column<int>(type: "integer", nullable: true),
                    scale_length = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    is_left_handed = table.Column<bool>(type: "boolean", nullable: true),
                    weight_grams = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_id = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    binding_material_id = table.Column<int>(type: "integer", nullable: true),
                    saddle_material_id = table.Column<int>(type: "integer", nullable: true),
                    nut_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_pin_material_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitars", x => x.id);
                    table.CheckConstraint("ck_back_material", "back_material_id IS NOT NULL OR (back_material_construction_id IS NULL AND back_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_bridge_material", "bridge_material_id IS NOT NULL OR (bridge_material_construction_id IS NULL AND bridge_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_fingerboard_material", "fingerboard_material_id IS NOT NULL OR (fingerboard_material_construction_id IS NULL AND fingerboard_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_neck_material", "neck_material_id IS NOT NULL OR (neck_material_construction_id IS NULL AND neck_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_number_of_frets", "number_of_frets IS NULL OR number_of_frets >= 0");
                    table.CheckConstraint("ck_number_of_strings", "number_of_strings IS NULL OR number_of_strings > 0");
                    table.CheckConstraint("ck_scale_length", "scale_length IS NULL OR scale_length > 0");
                    table.CheckConstraint("ck_sides_material", "sides_material_id IS NOT NULL OR (sides_material_construction_id IS NULL AND sides_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_top_material", "top_material_id IS NOT NULL OR (top_material_construction_id IS NULL AND top_material_grade_id IS NULL)");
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
                        name: "fk_guitars_guitar_types_guitar_type_id",
                        column: x => x.guitar_type_id,
                        principalTable: "guitar_types",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitars_material_constructions_back_material_construction_id",
                        column: x => x.back_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_constructions_bridge_material_construction",
                        column: x => x.bridge_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_constructions_fingerboard_material_constru",
                        column: x => x.fingerboard_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_constructions_neck_material_construction_id",
                        column: x => x.neck_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_constructions_sides_material_construction_",
                        column: x => x.sides_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_constructions_top_material_construction_id",
                        column: x => x.top_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_grades_back_material_grade_id",
                        column: x => x.back_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_grades_bridge_material_grade_id",
                        column: x => x.bridge_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_grades_fingerboard_material_grade_id",
                        column: x => x.fingerboard_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_grades_neck_material_grade_id",
                        column: x => x.neck_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_grades_sides_material_grade_id",
                        column: x => x.sides_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitars_material_grades_top_material_grade_id",
                        column: x => x.top_material_grade_id,
                        principalTable: "material_grades",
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
                name: "user_luthier_verifications",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    luthier_id = table.Column<int>(type: "integer", nullable: false),
                    extended = table.Column<bool>(type: "boolean", nullable: false),
                    granted_by_id = table.Column<int>(type: "integer", nullable: true),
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
                name: "guitarist_revision_pending_brands",
                columns: table => new
                {
                    revision_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revision_pending_brands", x => new { x.guitarist_revision_id, x.revision_id });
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
                name: "guitarist_revisions_brands",
                columns: table => new
                {
                    brand_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_brands", x => new { x.guitarist_revision_id, x.brand_id });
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
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_luthiers", x => new { x.guitarist_revision_id, x.luthier_id });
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
                name: "guitarist_revisions_guitars",
                columns: table => new
                {
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revisions_guitars", x => new { x.guitarist_revision_id, x.guitar_id });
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
                    is_primary = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitarists_guitars", x => new { x.guitarist_id, x.guitar_id });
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
                name: "sound_profile_votes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    tone_bright_warm = table.Column<byte>(type: "smallint", nullable: false),
                    sustain_short_long = table.Column<byte>(type: "smallint", nullable: false),
                    attack_slow_fast = table.Column<byte>(type: "smallint", nullable: false),
                    clarity_muddy_clear = table.Column<byte>(type: "smallint", nullable: false),
                    dynamic_range_small_large = table.Column<byte>(type: "smallint", nullable: false),
                    body_thin_full = table.Column<byte>(type: "smallint", nullable: false),
                    volume_quiet_loud = table.Column<byte>(type: "smallint", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by_id = table.Column<int>(type: "integer", nullable: true),
                    updated_by_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_sound_profile_votes", x => x.id);
                    table.ForeignKey(
                        name: "fk_sound_profile_votes_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_sound_profile_votes_users_created_by_id",
                        column: x => x.created_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_sound_profile_votes_users_updated_by_id",
                        column: x => x.updated_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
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
                name: "guitar_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    guitar_id = table.Column<int>(type: "integer", nullable: true),
                    brand_revision_id = table.Column<int>(type: "integer", nullable: true),
                    luthier_revision_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    luthier_id = table.Column<int>(type: "integer", nullable: true),
                    brand_id = table.Column<int>(type: "integer", nullable: true),
                    country_id = table.Column<string>(type: "text", nullable: true),
                    guitar_type_id = table.Column<int>(type: "integer", nullable: true),
                    guitar_body_shape_id = table.Column<int>(type: "integer", nullable: true),
                    guitar_bracing_type_id = table.Column<int>(type: "integer", nullable: true),
                    number_of_strings = table.Column<int>(type: "integer", nullable: true),
                    number_of_frets = table.Column<int>(type: "integer", nullable: true),
                    scale_length = table.Column<decimal>(type: "numeric(7,3)", precision: 7, scale: 3, nullable: true),
                    is_left_handed = table.Column<bool>(type: "boolean", nullable: true),
                    weight_grams = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_id = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    fingerboard_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    neck_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    top_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    back_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    sides_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_construction_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_material_grade_id = table.Column<int>(type: "integer", nullable: true),
                    binding_material_id = table.Column<int>(type: "integer", nullable: true),
                    saddle_material_id = table.Column<int>(type: "integer", nullable: true),
                    nut_material_id = table.Column<int>(type: "integer", nullable: true),
                    bridge_pin_material_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_revisions", x => x.id);
                    table.CheckConstraint("ck_back_material", "back_material_id IS NOT NULL OR (back_material_construction_id IS NULL AND back_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_bridge_material", "bridge_material_id IS NOT NULL OR (bridge_material_construction_id IS NULL AND bridge_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_fingerboard_material", "fingerboard_material_id IS NOT NULL OR (fingerboard_material_construction_id IS NULL AND fingerboard_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_guitar_revision_brand_target", "brand_id IS NULL OR brand_revision_id IS NULL");
                    table.CheckConstraint("ck_guitar_revision_luthier_target", "luthier_id IS NULL OR luthier_revision_id IS NULL");
                    table.CheckConstraint("ck_neck_material", "neck_material_id IS NOT NULL OR (neck_material_construction_id IS NULL AND neck_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_number_of_frets", "number_of_frets IS NULL OR number_of_frets >= 0");
                    table.CheckConstraint("ck_number_of_strings", "number_of_strings IS NULL OR number_of_strings > 0");
                    table.CheckConstraint("ck_scale_length", "scale_length IS NULL OR scale_length > 0");
                    table.CheckConstraint("ck_sides_material", "sides_material_id IS NOT NULL OR (sides_material_construction_id IS NULL AND sides_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_top_material", "top_material_id IS NOT NULL OR (top_material_construction_id IS NULL AND top_material_grade_id IS NULL)");
                    table.CheckConstraint("ck_weight_grams", "weight_grams IS NULL OR weight_grams > 0");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_brand_revisions_brand_revision_id",
                        column: x => x.brand_revision_id,
                        principalTable: "brand_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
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
                        name: "fk_guitar_revisions_guitar_types_guitar_type_id",
                        column: x => x.guitar_type_id,
                        principalTable: "guitar_types",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_guitar_revisions_luthier_revisions_luthier_revision_id",
                        column: x => x.luthier_revision_id,
                        principalTable: "luthier_revisions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_guitar_revisions_luthiers_luthier_id",
                        column: x => x.luthier_id,
                        principalTable: "luthiers",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_constructions_back_material_const",
                        column: x => x.back_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_constructions_bridge_material_con",
                        column: x => x.bridge_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_constructions_fingerboard_materia",
                        column: x => x.fingerboard_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_constructions_neck_material_const",
                        column: x => x.neck_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_constructions_sides_material_cons",
                        column: x => x.sides_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_constructions_top_material_constr",
                        column: x => x.top_material_construction_id,
                        principalTable: "material_constructions",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_grades_back_material_grade_id",
                        column: x => x.back_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_grades_bridge_material_grade_id",
                        column: x => x.bridge_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_grades_fingerboard_material_grade",
                        column: x => x.fingerboard_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_grades_neck_material_grade_id",
                        column: x => x.neck_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_grades_sides_material_grade_id",
                        column: x => x.sides_material_grade_id,
                        principalTable: "material_grades",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_guitar_revisions_material_grades_top_material_grade_id",
                        column: x => x.top_material_grade_id,
                        principalTable: "material_grades",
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
                });

            migrationBuilder.CreateTable(
                name: "guitarist_revision_pending_luthiers",
                columns: table => new
                {
                    revision_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revision_pending_luthiers", x => new { x.guitarist_revision_id, x.revision_id });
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
                name: "guitarist_revision_pending_guitars",
                columns: table => new
                {
                    revision_id = table.Column<int>(type: "integer", nullable: false),
                    guitarist_revision_id = table.Column<int>(type: "integer", nullable: false),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitarist_revision_pending_guitars", x => new { x.guitarist_revision_id, x.revision_id });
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
                name: "ix_guitar_revisions_back_material_construction_id",
                table: "guitar_revisions",
                column: "back_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_back_material_grade_id",
                table: "guitar_revisions",
                column: "back_material_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_back_material_id",
                table: "guitar_revisions",
                column: "back_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_binding_material_id",
                table: "guitar_revisions",
                column: "binding_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_brand_id",
                table: "guitar_revisions",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_brand_revision_id",
                table: "guitar_revisions",
                column: "brand_revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_bridge_material_construction_id",
                table: "guitar_revisions",
                column: "bridge_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_bridge_material_grade_id",
                table: "guitar_revisions",
                column: "bridge_material_grade_id");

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
                name: "ix_guitar_revisions_fingerboard_material_construction_id",
                table: "guitar_revisions",
                column: "fingerboard_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_fingerboard_material_grade_id",
                table: "guitar_revisions",
                column: "fingerboard_material_grade_id");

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
                name: "ix_guitar_revisions_guitar_type_id",
                table: "guitar_revisions",
                column: "guitar_type_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_luthier_id",
                table: "guitar_revisions",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_luthier_revision_id",
                table: "guitar_revisions",
                column: "luthier_revision_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_neck_material_construction_id",
                table: "guitar_revisions",
                column: "neck_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_neck_material_grade_id",
                table: "guitar_revisions",
                column: "neck_material_grade_id");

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
                name: "ix_guitar_revisions_sides_material_construction_id",
                table: "guitar_revisions",
                column: "sides_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_sides_material_grade_id",
                table: "guitar_revisions",
                column: "sides_material_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_sides_material_id",
                table: "guitar_revisions",
                column: "sides_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_top_material_construction_id",
                table: "guitar_revisions",
                column: "top_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_top_material_grade_id",
                table: "guitar_revisions",
                column: "top_material_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_top_material_id",
                table: "guitar_revisions",
                column: "top_material_id");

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
                name: "ix_guitarist_revisions_country_id",
                table: "guitarist_revisions",
                column: "country_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revisions_guitarist_id",
                table: "guitarist_revisions",
                column: "guitarist_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitarist_revisions_normalized_name",
                table: "guitarist_revisions",
                column: "normalized_name");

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
                name: "ix_guitars_back_material_construction_id",
                table: "guitars",
                column: "back_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_back_material_grade_id",
                table: "guitars",
                column: "back_material_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_back_material_id",
                table: "guitars",
                column: "back_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_binding_material_id",
                table: "guitars",
                column: "binding_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_brand_id",
                table: "guitars",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_bridge_material_construction_id",
                table: "guitars",
                column: "bridge_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_bridge_material_grade_id",
                table: "guitars",
                column: "bridge_material_grade_id");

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
                name: "ix_guitars_fingerboard_material_construction_id",
                table: "guitars",
                column: "fingerboard_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_fingerboard_material_grade_id",
                table: "guitars",
                column: "fingerboard_material_grade_id");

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
                name: "ix_guitars_guitar_type_id",
                table: "guitars",
                column: "guitar_type_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_luthier_id",
                table: "guitars",
                column: "luthier_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_neck_material_construction_id",
                table: "guitars",
                column: "neck_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_neck_material_grade_id",
                table: "guitars",
                column: "neck_material_grade_id");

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
                name: "ix_guitars_sides_material_construction_id",
                table: "guitars",
                column: "sides_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_sides_material_grade_id",
                table: "guitars",
                column: "sides_material_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_sides_material_id",
                table: "guitars",
                column: "sides_material_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_top_material_construction_id",
                table: "guitars",
                column: "top_material_construction_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_top_material_grade_id",
                table: "guitars",
                column: "top_material_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_top_material_id",
                table: "guitars",
                column: "top_material_id");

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
                name: "ix_sound_profile_votes_created_by_id",
                table: "sound_profile_votes",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_guitar_id",
                table: "sound_profile_votes",
                column: "guitar_id");

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_updated_by_id",
                table: "sound_profile_votes",
                column: "updated_by_id");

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
                name: "ix_user_luthier_verifications_granted_by_id",
                table: "user_luthier_verifications",
                column: "granted_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_luthier_verifications_luthier_id",
                table: "user_luthier_verifications",
                column: "luthier_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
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
                name: "data_protection_keys");

            migrationBuilder.DropTable(
                name: "guitarist_revision_pending_brands");

            migrationBuilder.DropTable(
                name: "guitarist_revision_pending_guitars");

            migrationBuilder.DropTable(
                name: "guitarist_revision_pending_luthiers");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_brands");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_guitars");

            migrationBuilder.DropTable(
                name: "guitarist_revisions_luthiers");

            migrationBuilder.DropTable(
                name: "guitarists_brands");

            migrationBuilder.DropTable(
                name: "guitarists_guitars");

            migrationBuilder.DropTable(
                name: "guitarists_luthiers");

            migrationBuilder.DropTable(
                name: "sound_profile_votes");

            migrationBuilder.DropTable(
                name: "user_brand_verifications");

            migrationBuilder.DropTable(
                name: "user_guitar_verifications");

            migrationBuilder.DropTable(
                name: "user_guitarist_verifications");

            migrationBuilder.DropTable(
                name: "user_luthier_verifications");

            migrationBuilder.DropTable(
                name: "AspNetRoles");

            migrationBuilder.DropTable(
                name: "guitar_revisions");

            migrationBuilder.DropTable(
                name: "guitarist_revisions");

            migrationBuilder.DropTable(
                name: "brand_revisions");

            migrationBuilder.DropTable(
                name: "guitars");

            migrationBuilder.DropTable(
                name: "luthier_revisions");

            migrationBuilder.DropTable(
                name: "guitarists");

            migrationBuilder.DropTable(
                name: "brands");

            migrationBuilder.DropTable(
                name: "guitar_body_shapes");

            migrationBuilder.DropTable(
                name: "guitar_bracing_types");

            migrationBuilder.DropTable(
                name: "guitar_types");

            migrationBuilder.DropTable(
                name: "material_constructions");

            migrationBuilder.DropTable(
                name: "material_grades");

            migrationBuilder.DropTable(
                name: "materials");

            migrationBuilder.DropTable(
                name: "luthiers");

            migrationBuilder.DropTable(
                name: "revision_metadatas");

            migrationBuilder.DropTable(
                name: "countries");

            migrationBuilder.DropTable(
                name: "AspNetUsers");
        }
    }
}
