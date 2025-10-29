using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Models; // Model namespace'imizi ekliyoruz

namespace MontajUI.Backend.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        // Modellerimizi veritabanı tabloları (DbSet) olarak tanımlıyoruz
        public DbSet<Project> Projects { get; set; }
        public DbSet<Node> Nodes { get; set; }
        public DbSet<Edge> Edges { get; set; }
        public DbSet<User> Users { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Gerekirse burada ek ayarlar (ilişkiler, anahtarlar) yapılabilir
            // EF Core çoğu şeyi zaten otomatik olarak anlayacaktır.
        }
    }
}

