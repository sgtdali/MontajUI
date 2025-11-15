using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MontajUI.Backend.Migrations
{
    /// <inheritdoc />
    public partial class InventoryAssignments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_EquipmentStockMovements_EquipmentItems_EquipmentItemID",
                table: "EquipmentStockMovements");

            migrationBuilder.DropPrimaryKey(
                name: "PK_EquipmentStockMovements",
                table: "EquipmentStockMovements");

            migrationBuilder.RenameTable(
                name: "EquipmentStockMovements",
                newName: "InventoryMovements");

            migrationBuilder.RenameColumn(
                name: "UserName",
                table: "InventoryMovements",
                newName: "CreatedBy");

            migrationBuilder.RenameColumn(
                name: "Timestamp",
                table: "InventoryMovements",
                newName: "CreatedAt");

            migrationBuilder.RenameColumn(
                name: "EquipmentStockMovementID",
                table: "InventoryMovements",
                newName: "InventoryMovementId");

            migrationBuilder.RenameColumn(
                name: "EquipmentItemID",
                table: "InventoryMovements",
                newName: "EquipmentItemId");

            migrationBuilder.RenameIndex(
                name: "IX_EquipmentStockMovements_EquipmentItemID",
                table: "InventoryMovements",
                newName: "IX_InventoryMovements_EquipmentItemId");

            migrationBuilder.AlterColumn<string>(
                name: "Reason",
                table: "InventoryMovements",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(500)");

            migrationBuilder.AddColumn<int>(
                name: "InventoryAssignmentId",
                table: "InventoryMovements",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PersonnelId",
                table: "InventoryMovements",
                type: "int",
                nullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "PK_InventoryMovements",
                table: "InventoryMovements",
                column: "InventoryMovementId");

            migrationBuilder.AddColumn<int>(
                name: "AssignedQuantity",
                table: "EquipmentItems",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "InventoryAssignments",
                columns: table => new
                {
                    InventoryAssignmentId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EquipmentItemId = table.Column<int>(type: "int", nullable: false),
                    PersonnelId = table.Column<int>(type: "int", nullable: false),
                    QuantityRemaining = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Active"),
                    AssignedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ClosedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Note = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InventoryAssignments", x => x.InventoryAssignmentId);
                    table.ForeignKey(
                        name: "FK_InventoryAssignments_EquipmentItems_EquipmentItemId",
                        column: x => x.EquipmentItemId,
                        principalTable: "EquipmentItems",
                        principalColumn: "EquipmentItemID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_InventoryAssignments_Personnel_PersonnelId",
                        column: x => x.PersonnelId,
                        principalTable: "Personnel",
                        principalColumn: "PersonnelId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Assignments_Item_Person_Status",
                table: "InventoryAssignments",
                columns: new[] { "EquipmentItemId", "PersonnelId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_InventoryAssignments_PersonnelId",
                table: "InventoryAssignments",
                column: "PersonnelId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryMovements_InventoryAssignmentId",
                table: "InventoryMovements",
                column: "InventoryAssignmentId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryMovements_PersonnelId",
                table: "InventoryMovements",
                column: "PersonnelId");

            migrationBuilder.AddForeignKey(
                name: "FK_InventoryMovements_EquipmentItems_EquipmentItemId",
                table: "InventoryMovements",
                column: "EquipmentItemId",
                principalTable: "EquipmentItems",
                principalColumn: "EquipmentItemID",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_InventoryMovements_InventoryAssignments_InventoryAssignmentId",
                table: "InventoryMovements",
                column: "InventoryAssignmentId",
                principalTable: "InventoryAssignments",
                principalColumn: "InventoryAssignmentId",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_InventoryMovements_Personnel_PersonnelId",
                table: "InventoryMovements",
                column: "PersonnelId",
                principalTable: "Personnel",
                principalColumn: "PersonnelId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.Sql(
                """
                UPDATE InventoryMovements
                SET MovementType =
                    CASE
                        WHEN MovementType = 'entry' THEN 'IN'
                        WHEN MovementType = 'exit' THEN 'OUT'
                        WHEN MovementType = 'scrap' THEN 'SCRAP'
                        ELSE UPPER(MovementType)
                    END
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_InventoryMovements_EquipmentItems_EquipmentItemId",
                table: "InventoryMovements");

            migrationBuilder.DropForeignKey(
                name: "FK_InventoryMovements_InventoryAssignments_InventoryAssignmentId",
                table: "InventoryMovements");

            migrationBuilder.DropForeignKey(
                name: "FK_InventoryMovements_Personnel_PersonnelId",
                table: "InventoryMovements");

            migrationBuilder.DropTable(
                name: "InventoryAssignments");

            migrationBuilder.DropPrimaryKey(
                name: "PK_InventoryMovements",
                table: "InventoryMovements");

            migrationBuilder.DropIndex(
                name: "IX_InventoryMovements_InventoryAssignmentId",
                table: "InventoryMovements");

            migrationBuilder.DropIndex(
                name: "IX_InventoryMovements_PersonnelId",
                table: "InventoryMovements");

            migrationBuilder.DropColumn(
                name: "InventoryAssignmentId",
                table: "InventoryMovements");

            migrationBuilder.DropColumn(
                name: "PersonnelId",
                table: "InventoryMovements");

            migrationBuilder.DropColumn(
                name: "AssignedQuantity",
                table: "EquipmentItems");

            migrationBuilder.RenameTable(
                name: "InventoryMovements",
                newName: "EquipmentStockMovements");

            migrationBuilder.RenameColumn(
                name: "CreatedBy",
                table: "EquipmentStockMovements",
                newName: "UserName");

            migrationBuilder.RenameColumn(
                name: "CreatedAt",
                table: "EquipmentStockMovements",
                newName: "Timestamp");

            migrationBuilder.RenameColumn(
                name: "InventoryMovementId",
                table: "EquipmentStockMovements",
                newName: "EquipmentStockMovementID");

            migrationBuilder.RenameColumn(
                name: "EquipmentItemId",
                table: "EquipmentStockMovements",
                newName: "EquipmentItemID");

            migrationBuilder.RenameIndex(
                name: "IX_InventoryMovements_EquipmentItemId",
                table: "EquipmentStockMovements",
                newName: "IX_EquipmentStockMovements_EquipmentItemID");

            migrationBuilder.AlterColumn<string>(
                name: "Reason",
                table: "EquipmentStockMovements",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500,
                oldNullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "PK_EquipmentStockMovements",
                table: "EquipmentStockMovements",
                column: "EquipmentStockMovementID");

            migrationBuilder.AddForeignKey(
                name: "FK_EquipmentStockMovements_EquipmentItems_EquipmentItemID",
                table: "EquipmentStockMovements",
                column: "EquipmentItemID",
                principalTable: "EquipmentItems",
                principalColumn: "EquipmentItemID",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
