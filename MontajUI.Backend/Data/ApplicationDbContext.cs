using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Models;
using MontajUI.Backend.Models.Planning;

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
        public DbSet<MachineReservation> MachineReservations { get; set; }
        public DbSet<SiteLog> SiteLogs { get; set; }
        public DbSet<Issue> Issues { get; set; }
        public DbSet<InventoryMovement> InventoryMovements { get; set; }
        public DbSet<InventoryAssignment> InventoryAssignments { get; set; }
        public DbSet<InventoryLocation> InventoryLocations { get; set; }
        public DbSet<Location> Locations { get; set; }
        public DbSet<ItemLocationStock> ItemLocationStocks { get; set; }
        public DbSet<InventoryCountSession> InventoryCountSessions { get; set; }
        public DbSet<InventoryCountLine> InventoryCountLines { get; set; }
        public DbSet<PlanProject> PlanProjects { get; set; }
        public DbSet<PlanTask> PlanTasks { get; set; }
        public DbSet<PlanTaskLink> PlanTaskLinks { get; set; }
        public DbSet<PlanTaskAssignment> PlanTaskAssignments { get; set; }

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

            modelBuilder.Entity<MachineReservation>()
                .Property(r => r.StartDate)
                .HasColumnType("date");

            modelBuilder.Entity<MachineReservation>()
                .Property(r => r.EndDate)
                .HasColumnType("date");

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

            modelBuilder.Entity<PlanProject>()
                .HasIndex(p => p.Code)
                .IsUnique();

            modelBuilder.Entity<PlanProject>()
                .HasMany(p => p.Tasks)
                .WithOne(t => t.Project)
                .HasForeignKey(t => t.ProjectId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PlanProject>()
                .HasMany(p => p.Links)
                .WithOne(l => l.Project)
                .HasForeignKey(l => l.ProjectId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PlanTask>()
                .HasOne(t => t.ParentTask)
                .WithMany(t => t.ChildTasks)
                .HasForeignKey(t => t.ParentTaskId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PlanTask>()
                .Property(t => t.DurationDays)
                .HasDefaultValue(1);

            modelBuilder.Entity<PlanTask>()
                .Property(t => t.PercentComplete)
                .HasDefaultValue(0);

            modelBuilder.Entity<PlanTask>()
                .Property(t => t.SortOrder)
                .HasDefaultValue(0);

            modelBuilder.Entity<PlanTask>()
                .Property(t => t.IsCritical)
                .HasDefaultValue(false);

            modelBuilder.Entity<PlanTaskLink>()
                .HasIndex(l => new { l.ProjectId, l.PredecessorTaskId, l.SuccessorTaskId })
                .IsUnique();

            modelBuilder.Entity<PlanTaskLink>()
                .Property(l => l.LinkType)
                .HasMaxLength(5)
                .HasDefaultValue("FS");

            modelBuilder.Entity<PlanTaskLink>()
                .HasOne(l => l.PredecessorTask)
                .WithMany(t => t.SuccessorLinks)
                .HasForeignKey(l => l.PredecessorTaskId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PlanTaskLink>()
                .HasOne(l => l.SuccessorTask)
                .WithMany(t => t.PredecessorLinks)
                .HasForeignKey(l => l.SuccessorTaskId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PlanTaskAssignment>()
                .HasOne(a => a.Task)
                .WithMany(t => t.Assignments)
                .HasForeignKey(a => a.TaskId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PlanTaskAssignment>()
                .HasOne(a => a.Personnel)
                .WithMany()
                .HasForeignKey(a => a.PersonnelId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PlanTaskAssignment>()
                .Property(a => a.WorkHours)
                .HasPrecision(6, 2);
        }
    }
}
