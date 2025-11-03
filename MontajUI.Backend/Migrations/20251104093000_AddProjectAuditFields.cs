using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MontajUI.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddProjectAuditFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OlusturanKullanici",
                table: "Projects",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SonDuzenlemeTarihi",
                table: "Projects",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SonDuzenleyenKullanici",
                table: "Projects",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "OlusturanKullanici",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "SonDuzenlemeTarihi",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "SonDuzenleyenKullanici",
                table: "Projects");
        }
    }
}
