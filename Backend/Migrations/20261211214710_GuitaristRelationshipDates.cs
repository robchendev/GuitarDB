using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class GuitaristRelationshipDates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarists_luthiers",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarists_luthiers",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarists_guitars",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarists_guitars",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarists_brands",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarists_brands",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarist_revisions_luthiers",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarist_revisions_luthiers",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarist_revisions_guitars",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarist_revisions_guitars",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarist_revisions_brands",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarist_revisions_brands",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarist_revision_pending_luthiers",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarist_revision_pending_luthiers",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarist_revision_pending_guitars",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarist_revision_pending_guitars",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_date",
                table: "guitarist_revision_pending_brands",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_date",
                table: "guitarist_revision_pending_brands",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "primary_owner_id",
                table: "guitarists_guitars",
                type: "integer",
                nullable: true,
                computedColumnSql: "CASE WHEN is_primary THEN guitarist_id END",
                stored: true);

            migrationBuilder.AddColumn<int>(
                name: "primary_owner_id",
                table: "guitarist_revisions_guitars",
                type: "integer",
                nullable: true,
                computedColumnSql: "CASE WHEN is_primary THEN guitarist_revision_id END",
                stored: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarists_luthiers_dates",
                table: "guitarists_luthiers",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarists_guitars_dates",
                table: "guitarists_guitars",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarists_brands_dates",
                table: "guitarists_brands",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarist_revisions_luthiers_dates",
                table: "guitarist_revisions_luthiers",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarist_revisions_guitars_dates",
                table: "guitarist_revisions_guitars",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarist_revisions_brands_dates",
                table: "guitarist_revisions_brands",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarist_revision_pending_luthiers_dates",
                table: "guitarist_revision_pending_luthiers",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarist_revision_pending_guitars_dates",
                table: "guitarist_revision_pending_guitars",
                sql: "start_date <= end_date");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitarist_revision_pending_brands_dates",
                table: "guitarist_revision_pending_brands",
                sql: "start_date <= end_date");

            // EF cannot model deferred uniqueness. Null owners allow any number of non-primary links.
            migrationBuilder.Sql("""
                ALTER TABLE guitarists_guitars
                ADD CONSTRAINT uq_guitarists_guitars_primary
                UNIQUE (primary_owner_id) DEFERRABLE INITIALLY DEFERRED;
                ALTER TABLE guitarist_revisions_guitars
                ADD CONSTRAINT uq_guitarist_revisions_guitars_primary
                UNIQUE (primary_owner_id) DEFERRABLE INITIALLY DEFERRED;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropUniqueConstraint(
                name: "uq_guitarists_guitars_primary",
                table: "guitarists_guitars");

            migrationBuilder.DropUniqueConstraint(
                name: "uq_guitarist_revisions_guitars_primary",
                table: "guitarist_revisions_guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarists_luthiers_dates",
                table: "guitarists_luthiers");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarists_guitars_dates",
                table: "guitarists_guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarists_brands_dates",
                table: "guitarists_brands");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarist_revisions_luthiers_dates",
                table: "guitarist_revisions_luthiers");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarist_revisions_guitars_dates",
                table: "guitarist_revisions_guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarist_revisions_brands_dates",
                table: "guitarist_revisions_brands");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarist_revision_pending_luthiers_dates",
                table: "guitarist_revision_pending_luthiers");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarist_revision_pending_guitars_dates",
                table: "guitarist_revision_pending_guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitarist_revision_pending_brands_dates",
                table: "guitarist_revision_pending_brands");

            migrationBuilder.DropColumn(
                name: "primary_owner_id",
                table: "guitarists_guitars");

            migrationBuilder.DropColumn(
                name: "primary_owner_id",
                table: "guitarist_revisions_guitars");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarists_luthiers");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarists_luthiers");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarists_guitars");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarists_guitars");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarists_brands");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarists_brands");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarist_revisions_luthiers");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarist_revisions_luthiers");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarist_revisions_guitars");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarist_revisions_guitars");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarist_revisions_brands");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarist_revisions_brands");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarist_revision_pending_luthiers");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarist_revision_pending_luthiers");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarist_revision_pending_guitars");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarist_revision_pending_guitars");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "guitarist_revision_pending_brands");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "guitarist_revision_pending_brands");
        }
    }
}
