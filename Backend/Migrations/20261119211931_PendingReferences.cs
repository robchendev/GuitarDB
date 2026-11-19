using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class PendingReferences : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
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

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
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
                name: "brand_revision_id",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "luthier_revision_id",
                table: "guitar_revisions");
        }
    }
}
