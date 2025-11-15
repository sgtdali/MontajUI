using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MontajUI.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddInventoryLocationsPhase1A : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            const int DefaultLocationId = 1;

            migrationBuilder.CreateTable(
                name: "Locations",
                columns: table => new
                {
                    LocationId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Code = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    Description = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Locations", x => x.LocationId);
                });

            migrationBuilder.CreateTable(
                name: "ItemLocationStocks",
                columns: table => new
                {
                    ItemLocationStockId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EquipmentItemId = table.Column<int>(type: "int", nullable: false),
                    LocationId = table.Column<int>(type: "int", nullable: false),
                    QuantityOnHand = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ItemLocationStocks", x => x.ItemLocationStockId);
                    table.ForeignKey(
                        name: "FK_ItemLocationStocks_EquipmentItems_EquipmentItemId",
                        column: x => x.EquipmentItemId,
                        principalTable: "EquipmentItems",
                        principalColumn: "EquipmentItemID",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ItemLocationStocks_Locations_LocationId",
                        column: x => x.LocationId,
                        principalTable: "Locations",
                        principalColumn: "LocationId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ItemLocationStocks_EquipmentItemId",
                table: "ItemLocationStocks",
                column: "EquipmentItemId");

            migrationBuilder.CreateIndex(
                name: "IX_ItemLocationStocks_LocationId",
                table: "ItemLocationStocks",
                column: "LocationId");

            migrationBuilder.Sql($@"
IF NOT EXISTS (SELECT 1 FROM Locations WHERE LocationId = {DefaultLocationId})
BEGIN
    SET IDENTITY_INSERT Locations ON;
    INSERT INTO Locations (LocationId, Name, Code, Description, IsActive)
    VALUES ({DefaultLocationId}, 'Main Warehouse', 'MAIN', 'Default location for existing inventory', 1);
    SET IDENTITY_INSERT Locations OFF;
END
");

            migrationBuilder.Sql($@"
INSERT INTO ItemLocationStocks (EquipmentItemId, LocationId, QuantityOnHand)
SELECT EquipmentItemID, {DefaultLocationId}, ISNULL(Stok, 0)
FROM EquipmentItems
WHERE NOT EXISTS (
    SELECT 1 FROM ItemLocationStocks 
    WHERE ItemLocationStocks.EquipmentItemId = EquipmentItems.EquipmentItemID
);
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ItemLocationStocks");

            migrationBuilder.DropTable(
                name: "Locations");
        }
    }
}
