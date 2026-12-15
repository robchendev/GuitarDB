using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddPickups : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "pickups",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    normalized_maker = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(maker)", stored: true),
                    normalized_name = table.Column<string>(type: "text", nullable: true, computedColumnSql: "lower(name)", stored: true),
                    maker = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    type = table.Column<int>(type: "integer", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_pickups", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "guitar_revisions_pickups",
                columns: table => new
                {
                    pickup_id = table.Column<int>(type: "integer", nullable: false),
                    guitar_revision_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_revisions_pickups", x => new { x.guitar_revision_id, x.pickup_id });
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
                name: "guitars_pickups",
                columns: table => new
                {
                    pickup_id = table.Column<int>(type: "integer", nullable: false),
                    guitar_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_guitars_pickups", x => new { x.guitar_id, x.pickup_id });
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
                name: "pickup_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    pickup_id = table.Column<int>(type: "integer", nullable: true),
                    maker = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    type = table.Column<int>(type: "integer", nullable: true),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_pickup_revisions", x => x.id);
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

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_pickups_pickup_id",
                table: "guitar_revisions_pickups",
                column: "pickup_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_pickups_pickup_id",
                table: "guitars_pickups",
                column: "pickup_id");

            migrationBuilder.CreateIndex(
                name: "ix_pickup_revisions_pickup_id",
                table: "pickup_revisions",
                column: "pickup_id");

            migrationBuilder.CreateIndex(
                name: "ix_pickups_normalized_maker_normalized_name",
                table: "pickups",
                columns: new[] { "normalized_maker", "normalized_name" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM revision_metadatas
                WHERE id IN (SELECT id FROM pickup_revisions);
                """);

            migrationBuilder.DropTable(
                name: "guitar_revisions_pickups");

            migrationBuilder.DropTable(
                name: "guitars_pickups");

            migrationBuilder.DropTable(
                name: "pickup_revisions");

            migrationBuilder.DropTable(
                name: "pickups");
        }
    }
}
