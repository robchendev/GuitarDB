using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class SoundProfileReviews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes");

            migrationBuilder.AddColumn<string>(
                name: "review",
                table: "sound_profile_votes",
                type: "character varying(10000)",
                maxLength: 10000,
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes",
                sql: "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL OR COALESCE(review ~ '[^[:space:]]', FALSE)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM sound_profile_votes WHERE review IS NOT NULL) THEN
                        RAISE EXCEPTION 'Cannot remove written reviews while published reviews exist.';
                    END IF;
                END $$;
                """);

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "review",
                table: "sound_profile_votes");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes",
                sql: "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL");
        }
    }
}
