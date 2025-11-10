using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MontajUI.Backend.Migrations
{
    /// <inheritdoc />
    public partial class ExpandEquipmentItems : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AltGrup",
                table: "EquipmentItems",
                type: "nvarchar(120)",
                maxLength: 120,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "AnaGrup",
                table: "EquipmentItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "AraGrup",
                table: "EquipmentItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Durum",
                table: "EquipmentItems",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "GorselUrl",
                table: "EquipmentItems",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Lokasyon",
                table: "EquipmentItems",
                type: "nvarchar(120)",
                maxLength: 120,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SonKullanimTarihi",
                table: "EquipmentItems",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Stok",
                table: "EquipmentItems",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Tedarikci",
                table: "EquipmentItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UreticiKodu",
                table: "EquipmentItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AltGrup",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "AnaGrup",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "AraGrup",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "Durum",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "GorselUrl",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "Lokasyon",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "SonKullanimTarihi",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "Stok",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "Tedarikci",
                table: "EquipmentItems");

            migrationBuilder.DropColumn(
                name: "UreticiKodu",
                table: "EquipmentItems");
        }
    }
}
