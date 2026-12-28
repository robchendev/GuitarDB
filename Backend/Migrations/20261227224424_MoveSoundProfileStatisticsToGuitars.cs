using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class MoveSoundProfileStatisticsToGuitars : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<double>(
                name: "sound_profile_acoustic_volume_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_acoustic_volume_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_acoustic_volume_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_attack_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_attack_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_attack_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_dynamic_range_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_dynamic_range_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_dynamic_range_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_fullness_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_fullness_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_fullness_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_note_separation_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_note_separation_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_note_separation_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_overtones_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_overtones_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_overtones_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_sustain_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_sustain_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_sustain_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_tone_average",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_tone_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "sound_profile_tone_median",
                table: "guitars",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "sound_profile_vote_count",
                table: "guitars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.Sql("""
                CREATE FUNCTION public.refresh_guitar_sound_profile_statistics(affected_guitar_ids integer[])
                RETURNS void LANGUAGE plpgsql VOLATILE AS $$
                BEGIN
                    PERFORM id FROM public.guitars
                    WHERE id = ANY(affected_guitar_ids)
                    ORDER BY id FOR NO KEY UPDATE;

                    UPDATE public.guitars target SET
                        sound_profile_vote_count = statistics.vote_count,
                        sound_profile_tone_count = statistics.tone_count,
                        sound_profile_tone_average = statistics.tone_average,
                        sound_profile_tone_median = statistics.tone_median,
                        sound_profile_sustain_count = statistics.sustain_count,
                        sound_profile_sustain_average = statistics.sustain_average,
                        sound_profile_sustain_median = statistics.sustain_median,
                        sound_profile_attack_count = statistics.attack_count,
                        sound_profile_attack_average = statistics.attack_average,
                        sound_profile_attack_median = statistics.attack_median,
                        sound_profile_note_separation_count = statistics.note_separation_count,
                        sound_profile_note_separation_average = statistics.note_separation_average,
                        sound_profile_note_separation_median = statistics.note_separation_median,
                        sound_profile_overtones_count = statistics.overtones_count,
                        sound_profile_overtones_average = statistics.overtones_average,
                        sound_profile_overtones_median = statistics.overtones_median,
                        sound_profile_fullness_count = statistics.fullness_count,
                        sound_profile_fullness_average = statistics.fullness_average,
                        sound_profile_fullness_median = statistics.fullness_median,
                        sound_profile_dynamic_range_count = statistics.dynamic_range_count,
                        sound_profile_dynamic_range_average = statistics.dynamic_range_average,
                        sound_profile_dynamic_range_median = statistics.dynamic_range_median,
                        sound_profile_acoustic_volume_count = statistics.acoustic_volume_count,
                        sound_profile_acoustic_volume_average = statistics.acoustic_volume_average,
                        sound_profile_acoustic_volume_median = statistics.acoustic_volume_median
                    FROM (
                        SELECT guitar.id, count(vote.id)::integer AS vote_count,
                            count(vote.tone)::integer AS tone_count, avg(vote.tone::double precision) AS tone_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.tone::double precision) AS tone_median,
                            count(vote.sustain)::integer AS sustain_count, avg(vote.sustain::double precision) AS sustain_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.sustain::double precision) AS sustain_median,
                            count(vote.attack)::integer AS attack_count, avg(vote.attack::double precision) AS attack_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.attack::double precision) AS attack_median,
                            count(vote.note_separation)::integer AS note_separation_count, avg(vote.note_separation::double precision) AS note_separation_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.note_separation::double precision) AS note_separation_median,
                            count(vote.overtones)::integer AS overtones_count, avg(vote.overtones::double precision) AS overtones_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.overtones::double precision) AS overtones_median,
                            count(vote.fullness)::integer AS fullness_count, avg(vote.fullness::double precision) AS fullness_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.fullness::double precision) AS fullness_median,
                            count(vote.dynamic_range)::integer AS dynamic_range_count, avg(vote.dynamic_range::double precision) AS dynamic_range_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.dynamic_range::double precision) AS dynamic_range_median,
                            count(vote.acoustic_volume)::integer AS acoustic_volume_count, avg(vote.acoustic_volume::double precision) AS acoustic_volume_average,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.acoustic_volume::double precision) AS acoustic_volume_median
                        FROM public.guitars guitar
                        LEFT JOIN public.sound_profile_votes vote ON vote.guitar_id = guitar.id
                            AND EXISTS (SELECT 1 FROM public."AspNetUsers" voter WHERE voter.id = vote.user_id AND voter.count_votes)
                        WHERE guitar.id = ANY(affected_guitar_ids)
                        GROUP BY guitar.id
                    ) statistics
                    WHERE target.id = statistics.id AND (
                        target.sound_profile_vote_count,
                        target.sound_profile_tone_count, target.sound_profile_tone_average, target.sound_profile_tone_median,
                        target.sound_profile_sustain_count, target.sound_profile_sustain_average, target.sound_profile_sustain_median,
                        target.sound_profile_attack_count, target.sound_profile_attack_average, target.sound_profile_attack_median,
                        target.sound_profile_note_separation_count, target.sound_profile_note_separation_average, target.sound_profile_note_separation_median,
                        target.sound_profile_overtones_count, target.sound_profile_overtones_average, target.sound_profile_overtones_median,
                        target.sound_profile_fullness_count, target.sound_profile_fullness_average, target.sound_profile_fullness_median,
                        target.sound_profile_dynamic_range_count, target.sound_profile_dynamic_range_average, target.sound_profile_dynamic_range_median,
                        target.sound_profile_acoustic_volume_count, target.sound_profile_acoustic_volume_average, target.sound_profile_acoustic_volume_median
                    ) IS DISTINCT FROM (
                        statistics.vote_count,
                        statistics.tone_count, statistics.tone_average, statistics.tone_median,
                        statistics.sustain_count, statistics.sustain_average, statistics.sustain_median,
                        statistics.attack_count, statistics.attack_average, statistics.attack_median,
                        statistics.note_separation_count, statistics.note_separation_average, statistics.note_separation_median,
                        statistics.overtones_count, statistics.overtones_average, statistics.overtones_median,
                        statistics.fullness_count, statistics.fullness_average, statistics.fullness_median,
                        statistics.dynamic_range_count, statistics.dynamic_range_average, statistics.dynamic_range_median,
                        statistics.acoustic_volume_count, statistics.acoustic_volume_average, statistics.acoustic_volume_median
                    );
                END;
                $$;

                CREATE OR REPLACE FUNCTION public.sound_profile_votes_refresh_summaries()
                RETURNS trigger LANGUAGE plpgsql VOLATILE AS $$
                DECLARE affected_ids integer[];
                BEGIN
                    IF TG_OP = 'INSERT' THEN
                        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id) INTO affected_ids FROM new_votes;
                    ELSIF TG_OP = 'DELETE' THEN
                        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id) INTO affected_ids FROM old_votes;
                    ELSE
                        SELECT array_agg(guitar_id ORDER BY guitar_id) INTO affected_ids
                        FROM (SELECT guitar_id FROM new_votes UNION SELECT guitar_id FROM old_votes) changed;
                    END IF;
                    PERFORM public.refresh_guitar_sound_profile_statistics(affected_ids);
                    RETURN NULL;
                END;
                $$;
                ALTER FUNCTION public.sound_profile_votes_refresh_summaries() RENAME TO sound_profile_votes_refresh_statistics;
                ALTER TRIGGER sound_profile_votes_insert_summaries ON public.sound_profile_votes RENAME TO sound_profile_votes_insert_statistics;
                ALTER TRIGGER sound_profile_votes_update_summaries ON public.sound_profile_votes RENAME TO sound_profile_votes_update_statistics;
                ALTER TRIGGER sound_profile_votes_delete_summaries ON public.sound_profile_votes RENAME TO sound_profile_votes_delete_statistics;
                SELECT public.refresh_guitar_sound_profile_statistics(ARRAY(SELECT id FROM public.guitars ORDER BY id));
                DROP FUNCTION public.refresh_guitar_sound_profile_summaries(integer[]);
                """);
            migrationBuilder.DropTable(
                name: "guitar_sound_profile_summaries");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "sound_profile_acoustic_volume_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_acoustic_volume_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_acoustic_volume_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_attack_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_attack_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_attack_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_dynamic_range_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_dynamic_range_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_dynamic_range_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_fullness_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_fullness_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_fullness_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_note_separation_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_note_separation_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_note_separation_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_overtones_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_overtones_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_overtones_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_sustain_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_sustain_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_sustain_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_tone_average",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_tone_count",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_tone_median",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "sound_profile_vote_count",
                table: "guitars");

            migrationBuilder.CreateTable(
                name: "guitar_sound_profile_summaries",
                columns: table => new
                {
                    guitar_id = table.Column<int>(type: "integer", nullable: false),
                    acoustic_volume_average = table.Column<double>(type: "double precision", nullable: true),
                    acoustic_volume_count = table.Column<int>(type: "integer", nullable: false),
                    acoustic_volume_median = table.Column<double>(type: "double precision", nullable: true),
                    attack_average = table.Column<double>(type: "double precision", nullable: true),
                    attack_count = table.Column<int>(type: "integer", nullable: false),
                    attack_median = table.Column<double>(type: "double precision", nullable: true),
                    dynamic_range_average = table.Column<double>(type: "double precision", nullable: true),
                    dynamic_range_count = table.Column<int>(type: "integer", nullable: false),
                    dynamic_range_median = table.Column<double>(type: "double precision", nullable: true),
                    fullness_average = table.Column<double>(type: "double precision", nullable: true),
                    fullness_count = table.Column<int>(type: "integer", nullable: false),
                    fullness_median = table.Column<double>(type: "double precision", nullable: true),
                    note_separation_average = table.Column<double>(type: "double precision", nullable: true),
                    note_separation_count = table.Column<int>(type: "integer", nullable: false),
                    note_separation_median = table.Column<double>(type: "double precision", nullable: true),
                    overtones_average = table.Column<double>(type: "double precision", nullable: true),
                    overtones_count = table.Column<int>(type: "integer", nullable: false),
                    overtones_median = table.Column<double>(type: "double precision", nullable: true),
                    public_vote_count = table.Column<int>(type: "integer", nullable: false),
                    sustain_average = table.Column<double>(type: "double precision", nullable: true),
                    sustain_count = table.Column<int>(type: "integer", nullable: false),
                    sustain_median = table.Column<double>(type: "double precision", nullable: true),
                    tone_average = table.Column<double>(type: "double precision", nullable: true),
                    tone_count = table.Column<int>(type: "integer", nullable: false),
                    tone_median = table.Column<double>(type: "double precision", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_sound_profile_summaries", x => x.guitar_id);
                    table.ForeignKey(
                        name: "fk_guitar_sound_profile_summaries_guitars_guitar_id",
                        column: x => x.guitar_id,
                        principalTable: "guitars",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.Sql("""
                CREATE FUNCTION public.refresh_guitar_sound_profile_summaries(affected_guitar_ids integer[])
                RETURNS void LANGUAGE plpgsql VOLATILE AS $$
                BEGIN
                    PERFORM id FROM public.guitars
                    WHERE id = ANY(affected_guitar_ids)
                    ORDER BY id FOR NO KEY UPDATE;

                    INSERT INTO public.guitar_sound_profile_summaries (
                        guitar_id, public_vote_count,
                        tone_count, tone_average, tone_median,
                        sustain_count, sustain_average, sustain_median,
                        attack_count, attack_average, attack_median,
                        note_separation_count, note_separation_average, note_separation_median,
                        overtones_count, overtones_average, overtones_median,
                        fullness_count, fullness_average, fullness_median,
                        dynamic_range_count, dynamic_range_average, dynamic_range_median,
                        acoustic_volume_count, acoustic_volume_average, acoustic_volume_median
                    )
                    SELECT guitar.id, count(vote.id)::integer,
                        count(vote.tone)::integer, avg(vote.tone::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.tone::double precision),
                        count(vote.sustain)::integer, avg(vote.sustain::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.sustain::double precision),
                        count(vote.attack)::integer, avg(vote.attack::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.attack::double precision),
                        count(vote.note_separation)::integer, avg(vote.note_separation::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.note_separation::double precision),
                        count(vote.overtones)::integer, avg(vote.overtones::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.overtones::double precision),
                        count(vote.fullness)::integer, avg(vote.fullness::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.fullness::double precision),
                        count(vote.dynamic_range)::integer, avg(vote.dynamic_range::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.dynamic_range::double precision),
                        count(vote.acoustic_volume)::integer, avg(vote.acoustic_volume::double precision),
                        percentile_cont(0.5) WITHIN GROUP (ORDER BY vote.acoustic_volume::double precision)
                    FROM public.guitars guitar
                    LEFT JOIN public.sound_profile_votes vote ON vote.guitar_id = guitar.id
                        AND EXISTS (SELECT 1 FROM public."AspNetUsers" voter WHERE voter.id = vote.user_id AND voter.count_votes)
                    WHERE guitar.id = ANY(affected_guitar_ids)
                    GROUP BY guitar.id
                    ON CONFLICT (guitar_id) DO UPDATE SET
                        public_vote_count = EXCLUDED.public_vote_count,
                        tone_count = EXCLUDED.tone_count, tone_average = EXCLUDED.tone_average, tone_median = EXCLUDED.tone_median,
                        sustain_count = EXCLUDED.sustain_count, sustain_average = EXCLUDED.sustain_average, sustain_median = EXCLUDED.sustain_median,
                        attack_count = EXCLUDED.attack_count, attack_average = EXCLUDED.attack_average, attack_median = EXCLUDED.attack_median,
                        note_separation_count = EXCLUDED.note_separation_count, note_separation_average = EXCLUDED.note_separation_average, note_separation_median = EXCLUDED.note_separation_median,
                        overtones_count = EXCLUDED.overtones_count, overtones_average = EXCLUDED.overtones_average, overtones_median = EXCLUDED.overtones_median,
                        fullness_count = EXCLUDED.fullness_count, fullness_average = EXCLUDED.fullness_average, fullness_median = EXCLUDED.fullness_median,
                        dynamic_range_count = EXCLUDED.dynamic_range_count, dynamic_range_average = EXCLUDED.dynamic_range_average, dynamic_range_median = EXCLUDED.dynamic_range_median,
                        acoustic_volume_count = EXCLUDED.acoustic_volume_count, acoustic_volume_average = EXCLUDED.acoustic_volume_average, acoustic_volume_median = EXCLUDED.acoustic_volume_median;
                END;
                $$;
                CREATE OR REPLACE FUNCTION public.sound_profile_votes_refresh_statistics()
                RETURNS trigger LANGUAGE plpgsql VOLATILE AS $$
                DECLARE affected_ids integer[];
                BEGIN
                    IF TG_OP = 'INSERT' THEN
                        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id) INTO affected_ids FROM new_votes;
                    ELSIF TG_OP = 'DELETE' THEN
                        SELECT array_agg(DISTINCT guitar_id ORDER BY guitar_id) INTO affected_ids FROM old_votes;
                    ELSE
                        SELECT array_agg(guitar_id ORDER BY guitar_id) INTO affected_ids
                        FROM (SELECT guitar_id FROM new_votes UNION SELECT guitar_id FROM old_votes) changed;
                    END IF;
                    PERFORM public.refresh_guitar_sound_profile_summaries(affected_ids);
                    RETURN NULL;
                END;
                $$;
                ALTER FUNCTION public.sound_profile_votes_refresh_statistics() RENAME TO sound_profile_votes_refresh_summaries;
                ALTER TRIGGER sound_profile_votes_insert_statistics ON public.sound_profile_votes RENAME TO sound_profile_votes_insert_summaries;
                ALTER TRIGGER sound_profile_votes_update_statistics ON public.sound_profile_votes RENAME TO sound_profile_votes_update_summaries;
                ALTER TRIGGER sound_profile_votes_delete_statistics ON public.sound_profile_votes RENAME TO sound_profile_votes_delete_summaries;
                SELECT public.refresh_guitar_sound_profile_summaries(ARRAY(SELECT id FROM public.guitars ORDER BY id));
                DROP FUNCTION public.refresh_guitar_sound_profile_statistics(integer[]);
                """);
        }
    }
}
