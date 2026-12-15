using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddRevisableMaterials : Migration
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

            migrationBuilder.CreateIndex(
                name: "ix_material_revisions_material_id",
                table: "material_revisions",
                column: "material_id");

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
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM revision_metadatas AS metadata
                USING material_revisions AS revisions
                WHERE metadata.id = revisions.id;
                """);

            migrationBuilder.DropTable(
                name: "material_revisions");

            migrationBuilder.DropColumn(
                name: "description",
                table: "materials");

            migrationBuilder.DropColumn(
                name: "is_locked",
                table: "materials");
        }
    }
}
