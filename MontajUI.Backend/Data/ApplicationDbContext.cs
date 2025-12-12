using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Models;

namespace MontajUI.Backend.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Project> Projects { get; set; }
        public DbSet<Node> Nodes { get; set; }
        public DbSet<Edge> Edges { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<EquipmentItem> EquipmentItems { get; set; }
        public DbSet<Instruction> Instructions { get; set; }
        public DbSet<Personnel> Personnel { get; set; }
        public DbSet<DailyStatus> DailyStatuses { get; set; }
        public DbSet<SiteLog> SiteLogs { get; set; }
        public DbSet<Issue> Issues { get; set; }
        public DbSet<InventoryMovement> InventoryMovements { get; set; }
        public DbSet<InventoryAssignment> InventoryAssignments { get; set; }
        public DbSet<InventoryLocation> InventoryLocations { get; set; }
        public DbSet<Location> Locations { get; set; }
        public DbSet<ItemLocationStock> ItemLocationStocks { get; set; }
        public DbSet<InventoryCountSession> InventoryCountSessions { get; set; }
        public DbSet<InventoryCountLine> InventoryCountLines { get; set; }
        public DbSet<Supplier> Suppliers { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Node>()
                .HasOne(n => n.ParentNode)
                .WithMany(n => n.ChildNodes)
                .HasForeignKey(n => n.ParentNodeId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            modelBuilder.Entity<DailyStatus>()
                .HasIndex(s => new { s.PersonnelId, s.Date })
                .IsUnique();

            modelBuilder.Entity<DailyStatus>()
                .Property(s => s.StatusType)
                .HasConversion<int>();

            modelBuilder.Entity<DailyStatus>()
                .Property(s => s.Date)
                .HasColumnType("date");

            modelBuilder.Entity<Issue>()
                .Property(i => i.Status)
                .HasConversion<int>();

            modelBuilder.Entity<InventoryAssignment>()
                .HasIndex(a => new { a.EquipmentItemId, a.PersonnelId, a.Status })
                .HasDatabaseName("IX_Assignments_Item_Person_Status");

            modelBuilder.Entity<InventoryAssignment>()
                .Property(a => a.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Active");

            modelBuilder.Entity<InventoryAssignment>()
                .HasOne(a => a.EquipmentItem)
                .WithMany(i => i.Assignments)
                .HasForeignKey(a => a.EquipmentItemId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InventoryAssignment>()
                .HasOne(a => a.Personnel)
                .WithMany()
                .HasForeignKey(a => a.PersonnelId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InventoryMovement>()
                .HasOne(m => m.EquipmentItem)
                .WithMany(i => i.Movements)
                .HasForeignKey(m => m.EquipmentItemId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<InventoryMovement>()
                .HasOne(m => m.Personnel)
                .WithMany()
                .HasForeignKey(m => m.PersonnelId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InventoryMovement>()
                .HasOne(m => m.InventoryAssignment)
                .WithMany(a => a.Movements)
                .HasForeignKey(m => m.InventoryAssignmentId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<InventoryMovement>()
                .Property(m => m.CreatedAt)
                .HasColumnType("datetime2");

            modelBuilder.Entity<Location>()
                .Property(l => l.Name)
                .HasMaxLength(150);

            modelBuilder.Entity<Location>()
                .Property(l => l.Code)
                .HasMaxLength(50);

            modelBuilder.Entity<Location>()
                .Property(l => l.Description)
                .HasMaxLength(400);

            modelBuilder.Entity<ItemLocationStock>()
                .HasOne(ls => ls.EquipmentItem)
                .WithMany(i => i.LocationStocks)
                .HasForeignKey(ls => ls.EquipmentItemId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ItemLocationStock>()
                .HasOne(ls => ls.Location)
                .WithMany(l => l.ItemLocationStocks)
                .HasForeignKey(ls => ls.LocationId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<InventoryCountSession>()
                .HasOne(s => s.Location)
                .WithMany()
                .HasForeignKey(s => s.LocationId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InventoryCountSession>()
                .Property(s => s.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Open");

            modelBuilder.Entity<InventoryCountLine>()
                .HasOne(l => l.Session)
                .WithMany(s => s.Lines)
                .HasForeignKey(l => l.InventoryCountSessionId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<InventoryCountLine>()
                .HasOne(l => l.EquipmentItem)
                .WithMany()
                .HasForeignKey(l => l.EquipmentItemId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InventoryCountLine>()
                .HasOne(l => l.AdjustmentMovement)
                .WithMany()
                .HasForeignKey(l => l.AdjustmentMovementId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<SiteLog>()
                .Property(l => l.Date)
                .HasColumnType("date");

            modelBuilder.Entity<Supplier>()
                .Property(s => s.Name)
                .HasMaxLength(200);

            modelBuilder.Entity<Supplier>()
                .HasIndex(s => s.Name)
                .IsUnique();

            modelBuilder.Entity<EquipmentItem>()
                .HasOne(i => i.Supplier)
                .WithMany(s => s.EquipmentItems)
                .HasForeignKey(i => i.SupplierId)
                .OnDelete(DeleteBehavior.SetNull);

        }
    }
}
