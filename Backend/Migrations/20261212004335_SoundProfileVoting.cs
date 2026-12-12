using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class SoundProfileVoting : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // The unused scaffold has no defined scale or required contributor to migrate safely.
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                  IF EXISTS (SELECT 1 FROM sound_profile_votes) THEN
                    RAISE EXCEPTION 'Sound-profile scaffold data requires an explicit conversion before this migration. No data was changed.';
                  END IF;
                END $$;
                """);

            migrationBuilder.DropForeignKey(
                name: "fk_sound_profile_votes_users_created_by_id",
                table: "sound_profile_votes");

            migrationBuilder.DropForeignKey(
                name: "fk_sound_profile_votes_users_updated_by_id",
                table: "sound_profile_votes");

            migrationBuilder.DropIndex(
                name: "ix_sound_profile_votes_created_by_id",
                table: "sound_profile_votes");

            migrationBuilder.DropIndex(
                name: "ix_sound_profile_votes_guitar_id",
                table: "sound_profile_votes");

            migrationBuilder.DropIndex(
                name: "ix_sound_profile_votes_updated_by_id",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "attack_slow_fast",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "body_thin_full",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "clarity_muddy_clear",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "created_at",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "created_by_id",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "dynamic_range_small_large",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "sustain_short_long",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "tone_bright_warm",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "updated_by_id",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "volume_quiet_loud",
                table: "sound_profile_votes");

            migrationBuilder.AlterColumn<DateTime>(
                name: "updated_at",
                table: "sound_profile_votes",
                type: "timestamp with time zone",
                nullable: false,
                oldClrType: typeof(DateTime),
                oldType: "timestamp with time zone",
                oldNullable: true);

            migrationBuilder.AddColumn<short>(
                name: "acoustic_volume",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<short>(
                name: "attack",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<short>(
                name: "dynamic_range",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<short>(
                name: "fullness",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<short>(
                name: "note_separation",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<short>(
                name: "overtones",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<short>(
                name: "sustain",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<short>(
                name: "tone",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "user_id",
                table: "sound_profile_votes",
                type: "integer",
                nullable: false);

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_guitar_id_user_id",
                table: "sound_profile_votes",
                columns: new[] { "guitar_id", "user_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_user_id",
                table: "sound_profile_votes",
                column: "user_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_acoustic_volume",
                table: "sound_profile_votes",
                sql: "acoustic_volume BETWEEN -5 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_sound_profile_votes_answered",
                table: "sound_profile_votes",
                sql: "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL");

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

            migrationBuilder.AddForeignKey(
                name: "fk_sound_profile_votes_users_user_id",
                table: "sound_profile_votes",
                column: "user_id",
                principalTable: "AspNetUsers",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                  IF EXISTS (SELECT 1 FROM sound_profile_votes) THEN
                    RAISE EXCEPTION 'Export and explicitly remove sound profiles before reverting to the unused scaffold. No data was changed.';
                  END IF;
                END $$;
                """);

            migrationBuilder.DropForeignKey(
                name: "fk_sound_profile_votes_users_user_id",
                table: "sound_profile_votes");

            migrationBuilder.DropIndex(
                name: "ix_sound_profile_votes_guitar_id_user_id",
                table: "sound_profile_votes");

            migrationBuilder.DropIndex(
                name: "ix_sound_profile_votes_user_id",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_acoustic_volume",
                table: "sound_profile_votes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_sound_profile_votes_answered",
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

            migrationBuilder.DropColumn(
                name: "acoustic_volume",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "attack",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "dynamic_range",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "fullness",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "note_separation",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "overtones",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "sustain",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "tone",
                table: "sound_profile_votes");

            migrationBuilder.DropColumn(
                name: "user_id",
                table: "sound_profile_votes");

            migrationBuilder.AlterColumn<DateTime>(
                name: "updated_at",
                table: "sound_profile_votes",
                type: "timestamp with time zone",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "timestamp with time zone");

            migrationBuilder.AddColumn<byte>(
                name: "attack_slow_fast",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)0);

            migrationBuilder.AddColumn<byte>(
                name: "body_thin_full",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)0);

            migrationBuilder.AddColumn<byte>(
                name: "clarity_muddy_clear",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)0);

            migrationBuilder.AddColumn<DateTime>(
                name: "created_at",
                table: "sound_profile_votes",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<int>(
                name: "created_by_id",
                table: "sound_profile_votes",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<byte>(
                name: "dynamic_range_small_large",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)0);

            migrationBuilder.AddColumn<byte>(
                name: "sustain_short_long",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)0);

            migrationBuilder.AddColumn<byte>(
                name: "tone_bright_warm",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)0);

            migrationBuilder.AddColumn<int>(
                name: "updated_by_id",
                table: "sound_profile_votes",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<byte>(
                name: "volume_quiet_loud",
                table: "sound_profile_votes",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)0);

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_created_by_id",
                table: "sound_profile_votes",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_guitar_id",
                table: "sound_profile_votes",
                column: "guitar_id");

            migrationBuilder.CreateIndex(
                name: "ix_sound_profile_votes_updated_by_id",
                table: "sound_profile_votes",
                column: "updated_by_id");

            migrationBuilder.AddForeignKey(
                name: "fk_sound_profile_votes_users_created_by_id",
                table: "sound_profile_votes",
                column: "created_by_id",
                principalTable: "AspNetUsers",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_sound_profile_votes_users_updated_by_id",
                table: "sound_profile_votes",
                column: "updated_by_id",
                principalTable: "AspNetUsers",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }
    }
}
