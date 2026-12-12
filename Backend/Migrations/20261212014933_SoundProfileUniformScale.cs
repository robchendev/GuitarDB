using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class SoundProfileUniformScale : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_acoustic_volume",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_attack",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_dynamic_range",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_fullness",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_note_separation",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_overtones",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_sustain",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_tone",
                table: "sound_profile_votes");

            migrationBuilder.Sql("""
                UPDATE sound_profile_votes SET
                    tone = tone + 5, sustain = sustain + 5, attack = attack + 5,
                    note_separation = note_separation + 5, overtones = overtones + 5,
                    fullness = fullness + 5, dynamic_range = dynamic_range + 5,
                    acoustic_volume = acoustic_volume + 5;
                """);

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_acoustic_volume",
                table: "sound_profile_votes",
                sql: "acoustic_volume BETWEEN 0 AND 10");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_attack",
                table: "sound_profile_votes",
                sql: "attack BETWEEN 0 AND 10");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_dynamic_range",
                table: "sound_profile_votes",
                sql: "dynamic_range BETWEEN 0 AND 10");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_fullness",
                table: "sound_profile_votes",
                sql: "fullness BETWEEN 0 AND 10");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_note_separation",
                table: "sound_profile_votes",
                sql: "note_separation BETWEEN 0 AND 10");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_overtones",
                table: "sound_profile_votes",
                sql: "overtones BETWEEN 0 AND 10");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_sustain",
                table: "sound_profile_votes",
                sql: "sustain BETWEEN 0 AND 10");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_tone",
                table: "sound_profile_votes",
                sql: "tone BETWEEN 0 AND 10");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_acoustic_volume",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_attack",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_dynamic_range",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_fullness",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_note_separation",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_overtones",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_sustain",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_tone",
                table: "sound_profile_votes");

            migrationBuilder.Sql("""
                UPDATE sound_profile_votes SET
                    tone = tone - 5, sustain = sustain - 5, attack = attack - 5,
                    note_separation = note_separation - 5, overtones = overtones - 5,
                    fullness = fullness - 5, dynamic_range = dynamic_range - 5,
                    acoustic_volume = acoustic_volume - 5;
                """);

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_acoustic_volume",
                table: "sound_profile_votes",
                sql: "acoustic_volume BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_attack",
                table: "sound_profile_votes",
                sql: "attack BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_dynamic_range",
                table: "sound_profile_votes",
                sql: "dynamic_range BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_fullness",
                table: "sound_profile_votes",
                sql: "fullness BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_note_separation",
                table: "sound_profile_votes",
                sql: "note_separation BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_overtones",
                table: "sound_profile_votes",
                sql: "overtones BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_sustain",
                table: "sound_profile_votes",
                sql: "sustain BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_tone",
                table: "sound_profile_votes",
                sql: "tone BETWEEN -5 AND 5");
        }
    }
}
