using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class RevisableMaterialsAndConstructionGrades : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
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
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_material_construction_grades", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "material_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    material_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_material_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_material_revisions_materials_material_id",
                        column: x => x.material_id,
                        principalTable: "materials",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_material_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "material_construction_grade_revisions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    material_construction_grade_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_material_construction_grade_revisions", x => x.id);
                    table.ForeignKey(
                        name: "fk_material_construction_grade_revisions_material_construction",
                        column: x => x.material_construction_grade_id,
                        principalTable: "material_construction_grades",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_material_construction_grade_revisions_revision_metadatas_id",
                        column: x => x.id,
                        principalTable: "revision_metadatas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_material_construction_grade_revisions_material_construction",
                table: "material_construction_grade_revisions",
                column: "material_construction_grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_material_revisions_material_id",
                table: "material_revisions",
                column: "material_id");

            foreach (var table in GuitarTables)
            foreach (var part in Parts)
            {
                var column = $"{part}_material_construction_grade_id";
                migrationBuilder.AddColumn<int>(name: column, table: table, type: "integer", nullable: true);
                migrationBuilder.CreateIndex(name: $"ix_{table}_{column}", table: table, column: column);
            }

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
                SELECT metadata.id, baselines.material_id, baselines.name
                FROM metadata
                JOIN baselines ON baselines.revision_id = metadata.id;
                """);
            BackfillConstructionGrades(migrationBuilder);

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_back_material",
                table: "guitar_revisions",
                column: "back_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_bridge_materi",
                table: "guitar_revisions",
                column: "bridge_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_fingerboard_m",
                table: "guitar_revisions",
                column: "fingerboard_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_neck_material",
                table: "guitar_revisions",
                column: "neck_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_sides_materia",
                table: "guitar_revisions",
                column: "sides_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_top_material_",
                table: "guitar_revisions",
                column: "top_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_material_construction_grades_back_material_construc",
                table: "guitars",
                column: "back_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_material_construction_grades_bridge_material_constr",
                table: "guitars",
                column: "bridge_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_material_construction_grades_fingerboard_material_c",
                table: "guitars",
                column: "fingerboard_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_material_construction_grades_neck_material_construc",
                table: "guitars",
                column: "neck_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_material_construction_grades_sides_material_constru",
                table: "guitars",
                column: "sides_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_material_construction_grades_top_material_construct",
                table: "guitars",
                column: "top_material_construction_grade_id",
                principalTable: "material_construction_grades",
                principalColumn: "id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_back_material",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_bridge_materi",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_fingerboard_m",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_neck_material",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_sides_materia",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_material_construction_grades_top_material_",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_material_construction_grades_back_material_construc",
                table: "guitars");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_material_construction_grades_bridge_material_constr",
                table: "guitars");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_material_construction_grades_fingerboard_material_c",
                table: "guitars");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_material_construction_grades_neck_material_construc",
                table: "guitars");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_material_construction_grades_sides_material_constru",
                table: "guitars");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_material_construction_grades_top_material_construct",
                table: "guitars");

            GuardDowngrade(migrationBuilder);
            migrationBuilder.Sql("""
                DELETE FROM revision_metadatas WHERE id IN (
                    SELECT id FROM material_revisions UNION ALL SELECT id FROM material_construction_grade_revisions
                );
                """);

            foreach (var table in GuitarTables)
            foreach (var part in Parts)
                migrationBuilder.DropColumn(name: $"{part}_material_construction_grade_id", table: table);

            migrationBuilder.DropTable(
                name: "material_construction_grade_revisions");

            migrationBuilder.DropTable(
                name: "material_revisions");

            migrationBuilder.DropTable(
                name: "material_construction_grades");

            migrationBuilder.DropColumn(
                name: "description",
                table: "materials");

            migrationBuilder.DropColumn(
                name: "is_locked",
                table: "materials");

        }

        private static readonly string[] GuitarTables = ["guitars", "guitar_revisions"];
        private static readonly string[] Parts = ["fingerboard", "neck", "top", "back", "sides", "bridge"];

        private static void BackfillConstructionGrades(MigrationBuilder migrationBuilder)
        {
            // The unmapped legacy columns and lookups retain the exact values for a guarded downgrade.
            ReadLegacyPairs(migrationBuilder);
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM legacy_construction_grades GROUP BY lower(label) HAVING count(*) > 1) THEN
                        RAISE EXCEPTION 'Distinct legacy construction / grade selections share a label. Resolve the names before migrating.';
                    END IF;
                END $$;

                WITH requested(label) AS (
                    VALUES ('Solid AAA'), ('Solid AAAA'), ('Solid AAAAA'), ('Solid Master Grade'), ('HPL')
                ), labels AS (
                    SELECT label FROM legacy_construction_grades
                    UNION ALL
                    SELECT requested.label FROM requested
                    WHERE (EXISTS (SELECT 1 FROM revision_metadatas)
                           OR EXISTS (SELECT 1 FROM guitars)
                           OR EXISTS (SELECT 1 FROM legacy_construction_grades))
                      AND NOT EXISTS (
                          SELECT 1 FROM legacy_construction_grades AS legacy
                          WHERE lower(legacy.label) = lower(requested.label)
                      )
                ), inserted AS (
                    INSERT INTO material_construction_grades (name)
                    SELECT label FROM labels ORDER BY label
                    RETURNING id, name
                ), baselines AS MATERIALIZED (
                    SELECT id AS entry_id, name,
                           nextval(pg_get_serial_sequence('revision_metadatas', 'id'))::integer AS revision_id
                    FROM inserted
                ), metadata AS (
                    INSERT INTO revision_metadatas (id, status, version, comment, created_at)
                    SELECT revision_id, 4, 1, 'Initial construction / grade migration', CURRENT_TIMESTAMP
                    FROM baselines
                    RETURNING id
                )
                INSERT INTO material_construction_grade_revisions (id, material_construction_grade_id, name)
                SELECT m.id, b.entry_id, b.name FROM metadata AS m JOIN baselines AS b ON b.revision_id = m.id;
                """);

            var assignments = string.Join(",\n", Parts.Select(part =>
                $"{part}_material_construction_grade_id = ({LookupGradeId(part)})"));
            var hasLegacySelection = string.Join(" OR ", Parts.Select(part =>
                $"g.{part}_material_construction_id IS NOT NULL OR g.{part}_material_grade_id IS NOT NULL"));
            foreach (var table in GuitarTables)
                migrationBuilder.Sql($"UPDATE {table} AS g SET {assignments} WHERE {hasLegacySelection};");
        }

        private static void GuardDowngrade(MigrationBuilder migrationBuilder)
        {
            ReadLegacyPairs(migrationBuilder);
            var hasChangedSelection = string.Join(" OR ", Parts.Select(part =>
                $"g.{part}_material_construction_grade_id IS DISTINCT FROM ({LookupGradeId(part)})" +
                $" OR ((g.{part}_material_construction_id IS NOT NULL OR g.{part}_material_grade_id IS NOT NULL)" +
                $" AND g.{part}_material_construction_grade_id IS NULL)"));
            var comparison = string.Join(" OR ", GuitarTables.Select(table =>
                $"EXISTS (SELECT 1 FROM {table} AS g WHERE {hasChangedSelection})"));
            migrationBuilder.Sql($"""
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1 FROM revision_metadatas AS m
                        WHERE (m.id IN (SELECT id FROM material_revisions)
                               OR m.id IN (SELECT id FROM material_construction_grade_revisions))
                          AND (m.status <> 4 OR m.version IS DISTINCT FROM 1 OR m.created_by_id IS NOT NULL
                               OR m.updated_by_id IS NOT NULL OR m.parent_revision_id IS NOT NULL)
                    ) OR EXISTS (SELECT 1 FROM materials WHERE description IS NOT NULL OR is_locked)
                      OR EXISTS (SELECT 1 FROM material_construction_grades WHERE description IS NOT NULL OR is_locked)
                      OR {comparison} THEN
                        RAISE EXCEPTION 'Downgrade would discard Material work or changed construction / grade selections.';
                    END IF;
                END $$;
                """);
        }

        private static string LookupGradeId(string part)
            => $"""
                SELECT combined.id FROM legacy_construction_grades AS legacy
                JOIN material_construction_grades AS combined ON combined.name = legacy.label
                WHERE legacy.construction_id IS NOT DISTINCT FROM g.{part}_material_construction_id
                  AND legacy.grade_id IS NOT DISTINCT FROM g.{part}_material_grade_id
                """;

        private static void ReadLegacyPairs(MigrationBuilder migrationBuilder)
        {
            var partPairs = string.Join(",\n", Parts.Select(part =>
                $"(g.{part}_material_construction_id, g.{part}_material_grade_id)"));
            var guitarPairs = string.Join("\nUNION\n", GuitarTables.Select(table => $"""
                SELECT pair.construction_id, pair.grade_id FROM {table} AS g
                CROSS JOIN LATERAL (VALUES {partPairs}) AS pair(construction_id, grade_id)
                WHERE pair.construction_id IS NOT NULL OR pair.grade_id IS NOT NULL
                """));
            migrationBuilder.Sql($"""
                CREATE TEMP TABLE legacy_construction_grades ON COMMIT DROP AS
                SELECT pair.construction_id, pair.grade_id,
                       concat_ws(' ', btrim(c.name), CASE WHEN lower(btrim(gr.name)) = 'master' THEN 'Master Grade' ELSE btrim(gr.name) END) AS label
                FROM (
                    {guitarPairs}
                    UNION SELECT id, NULL FROM material_constructions
                    UNION SELECT NULL, id FROM material_grades
                ) AS pair
                LEFT JOIN material_constructions AS c ON c.id = pair.construction_id
                LEFT JOIN material_grades AS gr ON gr.id = pair.grade_id;
                """);
        }
    }
}
