using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using MontajUI.Desktop.Data;

#nullable disable

namespace MontajUI.Desktop.Migrations
{
    [DbContext(typeof(AppDbContext))]
    [Migration("20251222123000_AddProjectHierarchyFields")]
    partial class AddProjectHierarchyFields
    {
        protected override void BuildTargetModel(ModelBuilder modelBuilder)
        {
            modelBuilder
                .HasAnnotation("ProductVersion", "8.0.6")
                .HasAnnotation("Relational:MaxIdentifierLength", 128);

            SqliteModelBuilderExtensions.UseAutoincrementColumns(modelBuilder);

            modelBuilder.Entity("MontajUI.Desktop.Models.Project", b =>
                {
                    b.Property<int>("ProjeID")
                        .ValueGeneratedOnAdd()
                        .HasColumnType("INTEGER");

                    SqlitePropertyBuilderExtensions.UseIdentityColumn(b.Property<int>("ProjeID"));

                    b.Property<string>("OlusturanKullanici")
                        .HasMaxLength(100)
                        .HasColumnType("TEXT");

                    b.Property<DateTime>("OlusturmaTarihi")
                        .HasColumnType("TEXT");

                    b.Property<int?>("ParentProjectId")
                        .HasColumnType("INTEGER");

                    b.Property<string>("ProjectType")
                        .IsRequired()
                        .HasMaxLength(20)
                        .HasColumnType("TEXT");

                    b.Property<string>("ProjeAdi")
                        .IsRequired()
                        .HasMaxLength(100)
                        .HasColumnType("TEXT");

                    b.Property<DateTime?>("SonDuzenlemeTarihi")
                        .HasColumnType("TEXT");

                    b.Property<string>("SonDuzenleyenKullanici")
                        .HasMaxLength(100)
                        .HasColumnType("TEXT");

                    b.HasKey("ProjeID");

                    b.ToTable("Projects");
                });
        }
    }
}
