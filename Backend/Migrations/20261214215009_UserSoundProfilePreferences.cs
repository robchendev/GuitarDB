using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class UserSoundProfilePreferences : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "user_sound_profile_preferences",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    is_private = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    tone = table.Column<short>(type: "smallint", nullable: true),
                    sustain = table.Column<short>(type: "smallint", nullable: true),
                    attack = table.Column<short>(type: "smallint", nullable: true),
                    note_separation = table.Column<short>(type: "smallint", nullable: true),
                    overtones = table.Column<short>(type: "smallint", nullable: true),
                    fullness = table.Column<short>(type: "smallint", nullable: true),
                    dynamic_range = table.Column<short>(type: "smallint", nullable: true),
                    acoustic_volume = table.Column<short>(type: "smallint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_sound_profile_preferences", x => x.user_id);
                    table.CheckConstraint("ck_user_sound_profile_preferences_acoustic_volume", "acoustic_volume BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_answered", "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL");
                    table.CheckConstraint("ck_user_sound_profile_preferences_attack", "attack BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_dynamic_range", "dynamic_range BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_fullness", "fullness BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_note_separation", "note_separation BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_overtones", "overtones BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_sustain", "sustain BETWEEN 0 AND 10");
                    table.CheckConstraint("ck_user_sound_profile_preferences_tone", "tone BETWEEN 0 AND 10");
                    table.ForeignKey(
                        name: "fk_user_sound_profile_preferences_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "user_sound_profile_preferences");
        }
    }
}
