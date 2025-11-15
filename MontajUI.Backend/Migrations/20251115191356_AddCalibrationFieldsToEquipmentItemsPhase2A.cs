using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MontajUI.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddCalibrationFieldsToEquipmentItemsPhase2A : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CalibrationIntervalDays",
                table: "EquipmentItems",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsCalibrationRequired",
                table: "EquipmentItems",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastCalibrationDate",
                table: "EquipmentItems",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CalibrationIntervalDays",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "IsCalibrationRequired",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "LastCalibrationDate",
                table: "EquipmentItems");
        }
    }
}
