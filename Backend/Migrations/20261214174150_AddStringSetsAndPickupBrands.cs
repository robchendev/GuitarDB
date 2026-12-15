using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddStringSetsAndPickupBrands : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_pickups_normalized_maker_normalized_name",
                table: "pickups");

            migrationBuilder.DropColumn(
                name: "normalized_maker",
                table: "pickups");

            migrationBuilder.RenameColumn(
                name: "maker",
                table: "pickups",
                newName: "legacy_maker");

            migrationBuilder.RenameColumn(
                name: "maker",
                table: "pickup_revisions",
                newName: "legacy_maker");

            migrationBuilder.AddColumn<int>(
                name: "brand_id",
                table: "pickups",
                type: "integer",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "legacy_maker",
                table: "pickups",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100);

            migrationBuilder.AddColumn<int>(
                name: "brand_id",
                table: "pickup_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "legacy_maker",
                table: "pickup_revisions",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100);

            // Legacy text has no country. Use the sole match or the countryless entry.
            // Match on the old lowercase identity so distinct live pickups never collapse.
            migrationBuilder.Sql("""
                WITH makers AS (
                    SELECT lower(maker) AS key, min(maker) AS name
                    FROM (
                        SELECT legacy_maker AS maker FROM pickups
                        UNION ALL
                        SELECT legacy_maker FROM pickup_revisions
                    ) legacy
                    WHERE maker !~ '^[[:space:]]*$'
                    GROUP BY lower(maker)
                ), matches AS (
                    SELECT m.key, m.name, CASE WHEN count(b.id) = 1 THEN min(b.id)
                        ELSE min(b.id) FILTER (WHERE b.country_id IS NULL) END AS brand_id
                    FROM makers m
                    LEFT JOIN brands b ON b.normalized_name = m.key
                    GROUP BY m.key, m.name
                ), new_brands AS (
                    INSERT INTO brands (name, is_locked)
                    SELECT name, false FROM matches WHERE brand_id IS NULL ORDER BY key
                    RETURNING normalized_name AS key, id AS brand_id
                ), resolved AS (
                    SELECT key, brand_id FROM matches WHERE brand_id IS NOT NULL
                    UNION ALL
                    SELECT key, brand_id FROM new_brands
                ), live_backfill AS (
                    UPDATE pickups p SET brand_id = r.brand_id
                    FROM resolved r WHERE lower(p.legacy_maker) = r.key
                )
                UPDATE pickup_revisions p SET brand_id = r.brand_id
                FROM resolved r WHERE lower(p.legacy_maker) = r.key;
                """);

            migrationBuilder.AddColumn<int>(
                name: "string_set_id",
                table: "guitars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "string_set_id",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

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

            migrationBuilder.CreateIndex(
                name: "ix_pickups_brand_id_normalized_name",
                table: "pickups",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_pickup_revisions_brand_id",
                table: "pickup_revisions",
                column: "brand_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_string_set_id",
                table: "guitars",
                column: "string_set_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_string_set_id",
                table: "guitar_revisions",
                column: "string_set_id");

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
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_string_sets_string_set_id",
                table: "guitar_revisions",
                column: "string_set_id",
                principalTable: "string_sets",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_string_sets_string_set_id",
                table: "guitars",
                column: "string_set_id",
                principalTable: "string_sets",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_pickup_revisions_brands_brand_id",
                table: "pickup_revisions",
                column: "brand_id",
                principalTable: "brands",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_pickups_brands_brand_id",
                table: "pickups",
                column: "brand_id",
                principalTable: "brands",
                principalColumn: "id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM revision_metadatas WHERE id IN (SELECT id FROM string_set_revisions);

                UPDATE pickups p SET legacy_maker = coalesce(
                    p.legacy_maker, (SELECT b.name FROM brands b WHERE b.id = p.brand_id), '');
                UPDATE pickup_revisions p SET legacy_maker = coalesce(
                    p.legacy_maker, (SELECT b.name FROM brands b WHERE b.id = p.brand_id), '');
                """);

            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_string_sets_string_set_id",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_string_sets_string_set_id",
                table: "guitars");

            migrationBuilder.DropForeignKey(
                name: "fk_pickup_revisions_brands_brand_id",
                table: "pickup_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_pickups_brands_brand_id",
                table: "pickups");

            migrationBuilder.DropTable(
                name: "string_set_revisions");

            migrationBuilder.DropTable(
                name: "string_sets");

            migrationBuilder.DropIndex(
                name: "ix_pickups_brand_id_normalized_name",
                table: "pickups");

            migrationBuilder.DropIndex(
                name: "ix_pickup_revisions_brand_id",
                table: "pickup_revisions");

            migrationBuilder.DropIndex(
                name: "ix_guitars_string_set_id",
                table: "guitars");

            migrationBuilder.DropIndex(
                name: "ix_guitar_revisions_string_set_id",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "brand_id",
                table: "pickups");

            migrationBuilder.RenameColumn(
                name: "legacy_maker",
                table: "pickups",
                newName: "maker");

            migrationBuilder.DropColumn(
                name: "brand_id",
                table: "pickup_revisions");

            migrationBuilder.RenameColumn(
                name: "legacy_maker",
                table: "pickup_revisions",
                newName: "maker");

            migrationBuilder.DropColumn(
                name: "string_set_id",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "string_set_id",
                table: "guitar_revisions");

            migrationBuilder.AlterColumn<string>(
                name: "maker",
                table: "pickups",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "maker",
                table: "pickup_revisions",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100,
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "normalized_maker",
                table: "pickups",
                type: "text",
                nullable: true,
                computedColumnSql: "lower(maker)",
                stored: true);

            migrationBuilder.CreateIndex(
                name: "ix_pickups_normalized_maker_normalized_name",
                table: "pickups",
                columns: new[] { "normalized_maker", "normalized_name" },
                unique: true);
        }
    }
}
