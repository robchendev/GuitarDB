using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class CountVotesInStatistics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "exclude_votes",
                table: "AspNetUsers",
                newName: "count_votes");

            migrationBuilder.Sql("""UPDATE "AspNetUsers" SET count_votes = NOT count_votes;""");

            migrationBuilder.AlterColumn<bool>(
                name: "count_votes",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true,
                oldClrType: typeof(bool),
                oldType: "boolean",
                oldDefaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "count_votes",
                table: "AspNetUsers",
                newName: "exclude_votes");

            migrationBuilder.Sql("""UPDATE "AspNetUsers" SET exclude_votes = NOT exclude_votes;""");

            migrationBuilder.AlterColumn<bool>(
                name: "exclude_votes",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: false,
                oldClrType: typeof(bool),
                oldType: "boolean",
                oldDefaultValue: true);
        }
    }
}
