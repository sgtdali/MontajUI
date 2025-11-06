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
        }
    }
}
