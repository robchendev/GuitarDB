using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AlignCatalogIdentity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_luthiers_name_country_id",
                table: "luthiers");

            migrationBuilder.DropIndex(
                name: "ix_guitars_name_brand_id",
                table: "guitars");

            migrationBuilder.DropIndex(
                name: "ix_brands_name_country_id",
                table: "brands");

            migrationBuilder.AddColumn<string>(
                name: "normalized_name",
                table: "luthiers",
                type: "text",
                nullable: true,
                computedColumnSql: "lower(name)",
                stored: true);

            migrationBuilder.AddColumn<string>(
                name: "normalized_name",
                table: "guitars",
                type: "text",
                nullable: true,
                computedColumnSql: "lower(name)",
                stored: true);

            migrationBuilder.AddColumn<string>(
                name: "normalized_name",
                table: "brands",
                type: "text",
                nullable: true,
                computedColumnSql: "lower(name)",
                stored: true);

            migrationBuilder.CreateIndex(
                name: "ix_luthiers_normalized_name_country_id",
                table: "luthiers",
                columns: new[] { "normalized_name", "country_id" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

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
                name: "ix_brands_normalized_name_country_id",
                table: "brands",
                columns: new[] { "normalized_name", "country_id" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_luthiers_normalized_name_country_id",
                table: "luthiers");

            migrationBuilder.DropIndex(
                name: "ix_guitars_normalized_name_brand_id",
                table: "guitars");

            migrationBuilder.DropIndex(
                name: "ix_guitars_normalized_name_luthier_id",
                table: "guitars");

            migrationBuilder.DropIndex(
                name: "ix_brands_normalized_name_country_id",
                table: "brands");

            migrationBuilder.DropColumn(
                name: "normalized_name",
                table: "luthiers");

            migrationBuilder.DropColumn(
                name: "normalized_name",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "normalized_name",
                table: "brands");

            migrationBuilder.CreateIndex(
                name: "ix_luthiers_name_country_id",
                table: "luthiers",
                columns: new[] { "name", "country_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_guitars_name_brand_id",
                table: "guitars",
                columns: new[] { "name", "brand_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_brands_name_country_id",
                table: "brands",
                columns: new[] { "name", "country_id" },
                unique: true);
        }
    }
}
