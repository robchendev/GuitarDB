using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class ElectricGuitarSpecifications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_guitar_types_guitar_type_id",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_guitar_types_guitar_type_id",
                table: "guitars");

            migrationBuilder.DropTable(
                name: "guitar_types");

            migrationBuilder.DropPrimaryKey(
                name: "PK_guitars_pickups",
                table: "guitars_pickups");

            migrationBuilder.DropIndex(
                name: "ix_guitars_guitar_type_id",
                table: "guitars");

            migrationBuilder.DropPrimaryKey(
                name: "pk_guitar_revisions_pickups",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropIndex(
                name: "ix_guitar_revisions_guitar_type_id",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "legacy_maker",
                table: "pickups");

            migrationBuilder.DropColumn(
                name: "legacy_maker",
                table: "pickup_revisions");

            migrationBuilder.DropColumn(
                name: "type",
                table: "pickups");

            migrationBuilder.DropColumn(
                name: "type",
                table: "pickup_revisions");

            migrationBuilder.DropColumn(
                name: "guitar_type_id",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "guitar_type_id",
                table: "guitar_revisions");

            migrationBuilder.AddColumn<int>(
                name: "power_requirement",
                table: "pickups",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "power_requirement",
                table: "pickup_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "neck_joint",
                table: "guitars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "neck_joint",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "magnetic_coil_construction",
                table: "pickups",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int[]>(
                name: "sensing_technologies",
                table: "pickups",
                type: "integer[]",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "magnetic_coil_construction",
                table: "pickup_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int[]>(
                name: "sensing_technologies",
                table: "pickup_revisions",
                type: "integer[]",
                nullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "pickup_id",
                table: "guitars_pickups",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<int>(
                name: "ordinal",
                table: "guitars_pickups",
                type: "integer",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "pickup_text",
                table: "guitars_pickups",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "position",
                table: "guitars_pickups",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "body_construction",
                table: "guitars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "body_material_id",
                table: "guitars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "bridge_string_locking",
                table: "guitars",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "fingerboard_end_radius_mm",
                table: "guitars",
                type: "numeric(7,3)",
                precision: 7,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "fingerboard_radius_mm",
                table: "guitars",
                type: "numeric(7,3)",
                precision: 7,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "fingerboard_radius_type",
                table: "guitars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "guitar_type",
                table: "guitars",
                type: "integer",
                nullable: false);

            migrationBuilder.AddColumn<bool>(
                name: "has_onboard_preamp",
                table: "guitars",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "has_vibrato",
                table: "guitars",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "locking_tuners",
                table: "guitars",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "nut_string_locking",
                table: "guitars",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "nut_width_mm",
                table: "guitars",
                type: "numeric(7,3)",
                precision: 7,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "supports_coil_splitting",
                table: "guitars",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "supports_coil_tapping",
                table: "guitars",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "tuner_gear_ratio",
                table: "guitars",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "pickup_id",
                table: "guitar_revisions_pickups",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<int>(
                name: "ordinal",
                table: "guitar_revisions_pickups",
                type: "integer",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "pickup_text",
                table: "guitar_revisions_pickups",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "position",
                table: "guitar_revisions_pickups",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "body_construction",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "body_material_id",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "bridge_string_locking",
                table: "guitar_revisions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "fingerboard_end_radius_mm",
                table: "guitar_revisions",
                type: "numeric(7,3)",
                precision: 7,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "fingerboard_radius_mm",
                table: "guitar_revisions",
                type: "numeric(7,3)",
                precision: 7,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "fingerboard_radius_type",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "guitar_type",
                table: "guitar_revisions",
                type: "integer",
                nullable: false);

            migrationBuilder.AddColumn<bool>(
                name: "has_onboard_preamp",
                table: "guitar_revisions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "has_vibrato",
                table: "guitar_revisions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "locking_tuners",
                table: "guitar_revisions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "nut_string_locking",
                table: "guitar_revisions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "nut_width_mm",
                table: "guitar_revisions",
                type: "numeric(7,3)",
                precision: 7,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "supports_coil_splitting",
                table: "guitar_revisions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "supports_coil_tapping",
                table: "guitar_revisions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "tuner_gear_ratio",
                table: "guitar_revisions",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "PK_guitars_pickups",
                table: "guitars_pickups",
                columns: new[] { "guitar_id", "ordinal" });

            migrationBuilder.AddPrimaryKey(
                name: "pk_guitar_revisions_pickups",
                table: "guitar_revisions_pickups",
                columns: new[] { "guitar_revision_id", "ordinal" });

            migrationBuilder.AddCheckConstraint(
                name: "ck_pickup_identity",
                table: "guitars_pickups",
                sql: "(pickup_id IS NOT NULL AND pickup_text IS NULL) OR (pickup_id IS NULL AND pickup_text IS NOT NULL AND length(btrim(pickup_text)) > 0)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_pickup_ordinal",
                table: "guitars_pickups",
                sql: "ordinal >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_pickup_position",
                table: "guitars_pickups",
                sql: "position IS NULL OR position BETWEEN 1 AND 8");

            migrationBuilder.CreateIndex(
                name: "ix_guitars_body_material_id",
                table: "guitars",
                column: "body_material_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_acoustic_specifications",
                table: "guitars",
                sql: "guitar_type IN (1, 2) OR bridge_pin_material_id IS NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_body_construction",
                table: "guitars",
                sql: "body_construction IS NULL OR body_construction IN (1, 2)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_electric_specifications",
                table: "guitars",
                sql: "guitar_type IN (3, 4) OR (has_vibrato IS NULL AND bridge_string_locking IS NULL AND nut_string_locking IS NULL)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_fingerboard_end_radius",
                table: "guitars",
                sql: "fingerboard_end_radius_mm IS NULL OR fingerboard_end_radius_mm > 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_fingerboard_radius",
                table: "guitars",
                sql: "fingerboard_radius_mm IS NULL OR fingerboard_radius_mm > 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_fingerboard_radius_type",
                table: "guitars",
                sql: "fingerboard_radius_type IS NULL OR fingerboard_radius_type BETWEEN 1 AND 3");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitar_type",
                table: "guitars",
                sql: "guitar_type BETWEEN 1 AND 4");

            migrationBuilder.AddCheckConstraint(
                name: "ck_hollow_construction",
                table: "guitars",
                sql: "guitar_type = 4 OR body_construction IS NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_neck_joint",
                table: "guitars",
                sql: "neck_joint IS NULL OR neck_joint BETWEEN 1 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_nut_width",
                table: "guitars",
                sql: "nut_width_mm IS NULL OR nut_width_mm > 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_required_hollow_construction",
                table: "guitars",
                sql: "guitar_type <> 4 OR body_construction IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_resonant_specifications",
                table: "guitars",
                sql: "guitar_type <> 3 OR (guitar_bracing_type_id IS NULL AND top_material_id IS NULL AND top_material_construction_grade_id IS NULL AND back_material_id IS NULL AND back_material_construction_grade_id IS NULL AND sides_material_id IS NULL AND sides_material_construction_grade_id IS NULL)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_solid_body_material",
                table: "guitars",
                sql: "guitar_type = 3 OR body_material_id IS NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_tuner_gear_ratio",
                table: "guitars",
                sql: "tuner_gear_ratio IS NULL OR tuner_gear_ratio > 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_pickup_identity",
                table: "guitar_revisions_pickups",
                sql: "(pickup_id IS NOT NULL AND pickup_text IS NULL) OR (pickup_id IS NULL AND pickup_text IS NOT NULL AND length(btrim(pickup_text)) > 0)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_pickup_ordinal",
                table: "guitar_revisions_pickups",
                sql: "ordinal >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_pickup_position",
                table: "guitar_revisions_pickups",
                sql: "position IS NULL OR position BETWEEN 1 AND 8");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_body_material_id",
                table: "guitar_revisions",
                column: "body_material_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_acoustic_specifications",
                table: "guitar_revisions",
                sql: "guitar_type IN (1, 2) OR bridge_pin_material_id IS NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_body_construction",
                table: "guitar_revisions",
                sql: "body_construction IS NULL OR body_construction IN (1, 2)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_electric_specifications",
                table: "guitar_revisions",
                sql: "guitar_type IN (3, 4) OR (has_vibrato IS NULL AND bridge_string_locking IS NULL AND nut_string_locking IS NULL)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_fingerboard_end_radius",
                table: "guitar_revisions",
                sql: "fingerboard_end_radius_mm IS NULL OR fingerboard_end_radius_mm > 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_fingerboard_radius",
                table: "guitar_revisions",
                sql: "fingerboard_radius_mm IS NULL OR fingerboard_radius_mm > 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_fingerboard_radius_type",
                table: "guitar_revisions",
                sql: "fingerboard_radius_type IS NULL OR fingerboard_radius_type BETWEEN 1 AND 3");

            migrationBuilder.AddCheckConstraint(
                name: "ck_guitar_type",
                table: "guitar_revisions",
                sql: "guitar_type BETWEEN 1 AND 4");

            migrationBuilder.AddCheckConstraint(
                name: "ck_hollow_construction",
                table: "guitar_revisions",
                sql: "guitar_type = 4 OR body_construction IS NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_neck_joint",
                table: "guitar_revisions",
                sql: "neck_joint IS NULL OR neck_joint BETWEEN 1 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "ck_nut_width",
                table: "guitar_revisions",
                sql: "nut_width_mm IS NULL OR nut_width_mm > 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_resonant_specifications",
                table: "guitar_revisions",
                sql: "guitar_type <> 3 OR (guitar_bracing_type_id IS NULL AND top_material_id IS NULL AND top_material_construction_grade_id IS NULL AND back_material_id IS NULL AND back_material_construction_grade_id IS NULL AND sides_material_id IS NULL AND sides_material_construction_grade_id IS NULL)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_solid_body_material",
                table: "guitar_revisions",
                sql: "guitar_type = 3 OR body_material_id IS NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_tuner_gear_ratio",
                table: "guitar_revisions",
                sql: "tuner_gear_ratio IS NULL OR tuner_gear_ratio > 0");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_materials_body_material_id",
                table: "guitar_revisions",
                column: "body_material_id",
                principalTable: "materials",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_materials_body_material_id",
                table: "guitars",
                column: "body_material_id",
                principalTable: "materials",
                principalColumn: "id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_guitar_revisions_materials_body_material_id",
                table: "guitar_revisions");

            migrationBuilder.DropForeignKey(
                name: "fk_guitars_materials_body_material_id",
                table: "guitars");

            migrationBuilder.DropPrimaryKey(
                name: "PK_guitars_pickups",
                table: "guitars_pickups");

            migrationBuilder.DropCheckConstraint(
                name: "ck_pickup_identity",
                table: "guitars_pickups");

            migrationBuilder.DropCheckConstraint(
                name: "ck_pickup_ordinal",
                table: "guitars_pickups");

            migrationBuilder.DropCheckConstraint(
                name: "ck_pickup_position",
                table: "guitars_pickups");

            migrationBuilder.DropIndex(
                name: "ix_guitars_body_material_id",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_acoustic_specifications",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_body_construction",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_electric_specifications",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_fingerboard_end_radius",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_fingerboard_radius",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_fingerboard_radius_type",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitar_type",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_hollow_construction",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_neck_joint",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_nut_width",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_required_hollow_construction",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_resonant_specifications",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_solid_body_material",
                table: "guitars");

            migrationBuilder.DropCheckConstraint(
                name: "ck_tuner_gear_ratio",
                table: "guitars");

            migrationBuilder.DropPrimaryKey(
                name: "pk_guitar_revisions_pickups",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropCheckConstraint(
                name: "ck_pickup_identity",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropCheckConstraint(
                name: "ck_pickup_ordinal",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropCheckConstraint(
                name: "ck_pickup_position",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropIndex(
                name: "ix_guitar_revisions_body_material_id",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_acoustic_specifications",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_body_construction",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_electric_specifications",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_fingerboard_end_radius",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_fingerboard_radius",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_fingerboard_radius_type",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_guitar_type",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_hollow_construction",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_neck_joint",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_nut_width",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_resonant_specifications",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_solid_body_material",
                table: "guitar_revisions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_tuner_gear_ratio",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "magnetic_coil_construction",
                table: "pickups");

            migrationBuilder.DropColumn(
                name: "sensing_technologies",
                table: "pickups");

            migrationBuilder.DropColumn(
                name: "magnetic_coil_construction",
                table: "pickup_revisions");

            migrationBuilder.DropColumn(
                name: "sensing_technologies",
                table: "pickup_revisions");

            migrationBuilder.DropColumn(
                name: "ordinal",
                table: "guitars_pickups");

            migrationBuilder.DropColumn(
                name: "pickup_text",
                table: "guitars_pickups");

            migrationBuilder.DropColumn(
                name: "position",
                table: "guitars_pickups");

            migrationBuilder.DropColumn(
                name: "body_construction",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "body_material_id",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "bridge_string_locking",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "fingerboard_end_radius_mm",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "fingerboard_radius_mm",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "fingerboard_radius_type",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "guitar_type",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "has_onboard_preamp",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "has_vibrato",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "locking_tuners",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "nut_string_locking",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "nut_width_mm",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "supports_coil_splitting",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "supports_coil_tapping",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "tuner_gear_ratio",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "ordinal",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropColumn(
                name: "pickup_text",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropColumn(
                name: "position",
                table: "guitar_revisions_pickups");

            migrationBuilder.DropColumn(
                name: "body_construction",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "body_material_id",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "bridge_string_locking",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "fingerboard_end_radius_mm",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "fingerboard_radius_mm",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "fingerboard_radius_type",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "guitar_type",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "has_onboard_preamp",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "has_vibrato",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "locking_tuners",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "nut_string_locking",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "nut_width_mm",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "supports_coil_splitting",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "supports_coil_tapping",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "tuner_gear_ratio",
                table: "guitar_revisions");

            migrationBuilder.DropColumn(
                name: "power_requirement",
                table: "pickups");

            migrationBuilder.DropColumn(
                name: "power_requirement",
                table: "pickup_revisions");

            migrationBuilder.DropColumn(
                name: "neck_joint",
                table: "guitars");

            migrationBuilder.DropColumn(
                name: "neck_joint",
                table: "guitar_revisions");

            migrationBuilder.AddColumn<int>(
                name: "type",
                table: "pickups",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "type",
                table: "pickup_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "guitar_type_id",
                table: "guitars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "guitar_type_id",
                table: "guitar_revisions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "legacy_maker",
                table: "pickups",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "legacy_maker",
                table: "pickup_revisions",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "pickup_id",
                table: "guitars_pickups",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "pickup_id",
                table: "guitar_revisions_pickups",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "PK_guitars_pickups",
                table: "guitars_pickups",
                columns: new[] { "guitar_id", "pickup_id" });

            migrationBuilder.AddPrimaryKey(
                name: "pk_guitar_revisions_pickups",
                table: "guitar_revisions_pickups",
                columns: new[] { "guitar_revision_id", "pickup_id" });

            migrationBuilder.CreateTable(
                name: "guitar_types",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_guitar_types", x => x.id);
                });

            migrationBuilder.CreateIndex(
                name: "ix_guitars_guitar_type_id",
                table: "guitars",
                column: "guitar_type_id");

            migrationBuilder.CreateIndex(
                name: "ix_guitar_revisions_guitar_type_id",
                table: "guitar_revisions",
                column: "guitar_type_id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitar_revisions_guitar_types_guitar_type_id",
                table: "guitar_revisions",
                column: "guitar_type_id",
                principalTable: "guitar_types",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_guitars_guitar_types_guitar_type_id",
                table: "guitars",
                column: "guitar_type_id",
                principalTable: "guitar_types",
                principalColumn: "id");
        }
    }
}
