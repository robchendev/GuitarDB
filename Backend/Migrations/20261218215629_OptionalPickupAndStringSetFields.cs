using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class OptionalPickupAndStringSetFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_string_sets_brand_id_normalized_name",
                table: "string_sets");

            migrationBuilder.DropIndex(
                name: "ix_pickups_brand_id_normalized_name",
                table: "pickups");

            migrationBuilder.AlterColumn<int>(
                name: "type",
                table: "pickups",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.CreateIndex(
                name: "ix_string_sets_brand_id_normalized_name",
                table: "string_sets",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

            migrationBuilder.CreateIndex(
                name: "ix_pickups_brand_id_normalized_name",
                table: "pickups",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_string_sets_brand_id_normalized_name",
                table: "string_sets");

            migrationBuilder.DropIndex(
                name: "ix_pickups_brand_id_normalized_name",
                table: "pickups");

            migrationBuilder.AlterColumn<int>(
                name: "type",
                table: "pickups",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_string_sets_brand_id_normalized_name",
                table: "string_sets",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_pickups_brand_id_normalized_name",
                table: "pickups",
                columns: new[] { "brand_id", "normalized_name" },
                unique: true);
        }
    }
}
