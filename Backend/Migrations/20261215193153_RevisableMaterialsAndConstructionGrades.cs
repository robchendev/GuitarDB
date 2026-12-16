using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    public partial class RevisableMaterialsAndConstructionGrades : Migration
    {
        private static readonly string[] GuitarTables = ["guitars", "guitar_revisions"];
        private static readonly string[] Parts = ["fingerboard", "neck", "top", "back", "sides", "bridge"];

        protected override void Up(MigrationBuilder migrationBuilder)
        {
            foreach (var table in GuitarTables)
            foreach (var part in Parts)
            {
                migrationBuilder.DropCheckConstraint($"ck_{part}_material", table);
                migrationBuilder.DropColumn($"{part}_material_construction_id", table);
                migrationBuilder.DropColumn($"{part}_material_grade_id", table);
            }

            migrationBuilder.DropTable("material_constructions");
            migrationBuilder.DropTable("material_grades");

            migrationBuilder.AddColumn<string>(
                name: "description",
                table: "materials",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "is_locked",
                table: "materials",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "material_construction_grades",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table => table.PrimaryKey("pk_material_construction_grades", x => x.id));

            CreateRevisionTable(migrationBuilder, "materials", "material_revisions", "material_id");
            CreateRevisionTable(migrationBuilder, "material_construction_grades", "material_construction_grade_revisions", "material_construction_grade_id");

            migrationBuilder.Sql("""
                WITH baselines AS MATERIALIZED (
                    SELECT id AS material_id, name,
                           nextval(pg_get_serial_sequence('revision_metadatas', 'id'))::integer AS revision_id
                    FROM materials
                ), metadata AS (
                    INSERT INTO revision_metadatas (id, status, version, comment, created_at)
                    SELECT revision_id, 4, 1, 'Baseline from existing material', CURRENT_TIMESTAMP
                    FROM baselines
                    RETURNING id
                )
                INSERT INTO material_revisions (id, material_id, name)
                SELECT m.id, b.material_id, b.name FROM metadata AS m JOIN baselines AS b ON b.revision_id = m.id;
                """);

            foreach (var table in GuitarTables)
            foreach (var part in Parts)
            {
                var column = $"{part}_material_construction_grade_id";
                AddSelection(migrationBuilder, table, column, "material_construction_grades");
                if (table == "guitars")
                    migrationBuilder.AddCheckConstraint(
                        name: $"ck_{part}_material",
                        table: table,
                        sql: $"{part}_material_id IS NOT NULL OR {column} IS NULL");
            }
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var table in GuitarTables)
            foreach (var part in Parts)
            {
                if (table == "guitars")
                    migrationBuilder.DropCheckConstraint($"ck_{part}_material", table);
                migrationBuilder.DropColumn($"{part}_material_construction_grade_id", table);
            }

            migrationBuilder.Sql("""
                DELETE FROM revision_metadatas WHERE id IN (
                    SELECT id FROM material_revisions
                    UNION ALL
                    SELECT id FROM material_construction_grade_revisions
                );
                """);
            migrationBuilder.DropTable("material_construction_grade_revisions");
            migrationBuilder.DropTable("material_revisions");
            migrationBuilder.DropTable("material_construction_grades");
            migrationBuilder.DropColumn("description", "materials");
            migrationBuilder.DropColumn("is_locked", "materials");

            foreach (var lookup in new[] { "material_constructions", "material_grades" })
                migrationBuilder.CreateTable(
                    name: lookup,
                    columns: table => new
                    {
                        id = table.Column<int>(type: "integer", nullable: false)
                            .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                        name = table.Column<string>(type: "text", nullable: false)
                    },
                    constraints: table => table.PrimaryKey($"pk_{lookup}", x => x.id));

            foreach (var table in GuitarTables)
            foreach (var part in Parts)
            {
                var construction = $"{part}_material_construction_id";
                var grade = $"{part}_material_grade_id";
                AddSelection(migrationBuilder, table, construction, "material_constructions");
                AddSelection(migrationBuilder, table, grade, "material_grades");
                migrationBuilder.AddCheckConstraint(
                    name: $"ck_{part}_material",
                    table: table,
                    sql: $"{part}_material_id IS NOT NULL OR ({construction} IS NULL AND {grade} IS NULL)");
            }
        }

        private static void AddSelection(MigrationBuilder migrationBuilder, string table, string column, string lookup)
        {
            migrationBuilder.AddColumn<int>(name: column, table: table, type: "integer", nullable: true);
            migrationBuilder.CreateIndex(name: $"ix_{table}_{column}", table: table, column: column);
            migrationBuilder.AddForeignKey(
                name: LimitIdentifier($"fk_{table}_{lookup}_{column}"),
                table: table,
                column: column,
                principalTable: lookup,
                principalColumn: "id");
        }

        private static void CreateRevisionTable(MigrationBuilder migrationBuilder, string live, string revisions, string entryId)
        {
            migrationBuilder.CreateTable(
                name: revisions,
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    entry_id = table.Column<int>(name: entryId, type: "integer", nullable: true),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey($"pk_{revisions}", x => x.id);
                    table.ForeignKey(
                        name: LimitIdentifier($"fk_{revisions}_{live}_{entryId}"),
                        column: x => x.entry_id,
                        principalTable: live,
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: $"fk_{revisions}_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });
            migrationBuilder.CreateIndex(
                name: LimitIdentifier($"ix_{revisions}_{entryId}"),
                table: revisions,
                column: entryId);
        }

        // Match the truncated names recorded by the EF naming convention.
        private static string LimitIdentifier(string name) => name.Length > 63 ? name[..62] : name;
    }
}
