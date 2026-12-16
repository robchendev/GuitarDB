using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class TutorialTagGroups : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "is_group_only",
                table: "tutorial_tags",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("""
                DO $$
                BEGIN
                  IF EXISTS (
                    SELECT 1 FROM tutorial_tags AS tag
                    WHERE tag.name IN ('Style', 'Technique')
                      AND (EXISTS (SELECT 1 FROM tutorial_tag_links AS link WHERE link.tags_id = tag.id)
                        OR EXISTS (SELECT 1 FROM tutorial_revision_tags AS link WHERE link.tags_id = tag.id))
                  ) THEN
                    RAISE EXCEPTION 'Style or Technique has direct assignments. Preserve them and resolve the tag organization before migrating.';
                  END IF;
                END $$;
                UPDATE tutorial_tags SET is_group_only = TRUE WHERE name IN ('Style', 'Technique');
                UPDATE tutorial_tags AS technique
                SET parent_id = NULL
                FROM tutorial_tags AS style
                WHERE technique.name = 'Technique'
                  AND style.name = 'Style'
                  AND technique.parent_id = style.id;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "is_group_only",
                table: "tutorial_tags");
        }
    }
}
