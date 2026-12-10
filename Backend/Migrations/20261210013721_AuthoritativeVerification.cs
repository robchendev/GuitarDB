using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AuthoritativeVerification : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "linked_account",
                table: "user_guitarist_verifications",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "ordinary_grant",
                table: "user_guitarist_verifications",
                type: "boolean",
                nullable: false,
                defaultValue: true);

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

            migrationBuilder.AddColumn<bool>(
                name: "show_guitarist_verifications",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "show_luthier_verifications",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "verification_requests",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    entity_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    entity_id = table.Column<int>(type: "integer", nullable: false),
                    entity_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    proof = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                    status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    reviewed_by_id = table.Column<int>(type: "integer", nullable: true),
                    reviewed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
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

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarist_verification_authority",
                table: "user_guitarist_verifications",
                sql: "linked_account OR ordinary_grant");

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
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "verification_requests");

            migrationBuilder.DropIndex(
                name: "ix_user_guitarist_verifications_user_id",
                table: "user_guitarist_verifications");

            migrationBuilder.DropIndex(
                name: "ux_user_guitarist_verifications_linked_guitarist",
                table: "user_guitarist_verifications");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarist_verification_authority",
                table: "user_guitarist_verifications");

            migrationBuilder.DropColumn(
                name: "linked_account",
                table: "user_guitarist_verifications");

            migrationBuilder.DropColumn(
                name: "ordinary_grant",
                table: "user_guitarist_verifications");

            migrationBuilder.DropColumn(
                name: "show_brand_verifications",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "show_guitar_verifications",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "show_guitarist_verifications",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "show_luthier_verifications",
                table: "AspNetUsers");
        }
    }
}
