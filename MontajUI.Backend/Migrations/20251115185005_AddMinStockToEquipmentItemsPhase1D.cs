using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MontajUI.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddMinStockToEquipmentItemsPhase1D : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "MinStock",
                table: "EquipmentItems",
                type: "int",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "MinStock",
                table: "EquipmentItems");
        }
    }
}
