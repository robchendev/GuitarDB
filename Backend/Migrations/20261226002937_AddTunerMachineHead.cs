using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddTunerMachineHead : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "tuner_machine_head_id",
                table: "guitars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "tuner_machine_head_id",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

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

            migrationBuilder.CreateIndex(
                name: "ix_guitars_tuner_machine_head_id",
                table: "guitars",
                column: "tuner_machine_head_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_tuner_machine_head_id",
                table: "guitar_revisions",
                column: "tuner_machine_head_id");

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

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_tuner_machine_heads_tuner_machine_head_id",
                table: "guitar_revisions",
                column: "tuner_machine_head_id",
                principalTable: "tuner_machine_heads",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_tuner_machine_heads_tuner_machine_head_id",
                table: "guitars",
                column: "tuner_machine_head_id",
                principalTable: "tuner_machine_heads",
                principalColumn: "id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_tuner_machine_heads_tuner_machine_head_id",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_tuner_machine_heads_tuner_machine_head_id",
                table: "guitars");

            migrationBuilder.DropTable(
                name: "tuner_machine_head_revisions");

            migrationBuilder.DropTable(
                name: "tuner_machine_heads");

            migrationBuilder.DropIndex(
                name: "ix_guitars_tuner_machine_head_id",
                table: "guitars");

            migrationBuilder.DropIndex(
                name: "ix_guitar_revisions_tuner_machine_head_id",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "tuner_machine_head_id",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "tuner_machine_head_id",
                table: "guitar_revisions");
        }
    }
}
