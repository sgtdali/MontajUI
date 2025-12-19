using System;
using System.Linq;
using MontajUI.Backend.Models;
using BCryptNet = BCrypt.Net.BCrypt;

namespace MontajUI.Backend.Data
{
    public static class DbSeeder
    {
        public static void Seed(ApplicationDbContext context)
        {
            if (!context.Personnel.Any())
            {
                context.Personnel.AddRange(
                    new Personnel
                    {
                        FullName = "Ahmet Uygur",
                        Department = "Montaj",
                        Role = "Montaj Muhendisi",
                        EmploymentStatus = "Active",
                        CreatedAt = DateTime.UtcNow,
                    },
                    new Personnel
                    {
                        FullName = "Berkay Demir",
                        Department = "Kurulum",
                        Role = "Kurulum Muhendisi",
                        EmploymentStatus = "Active",
                        CreatedAt = DateTime.UtcNow,
                    },
                    new Personnel
                    {
                        FullName = "Ceren Arslan",
                        Department = "Elektrik",
                        Role = "Elektrik Operatoru",
                        EmploymentStatus = "Active",
                        CreatedAt = DateTime.UtcNow,
                    },
                    new Personnel
                    {
                        FullName = "Deniz Oz",
                        Department = "Akiskan",
                        Role = "Akiskan Operatoru",
                        EmploymentStatus = "Active",
                        CreatedAt = DateTime.UtcNow,
                    }
                );
                context.SaveChanges();
            }

            if (!context.DailyStatuses.Any())
            {
                var today = DateTime.UtcNow.Date;
                var personnelIds = context.Personnel.Select(p => p.PersonnelId).ToList();
                foreach (var personId in personnelIds)
                {
                    for (var i = 0; i < 7; i++)
                    {
                        var date = today.AddDays(i);
                        context.DailyStatuses.Add(new DailyStatus
                        {
                            PersonnelId = personId,
                            Date = date,
                            StatusType = PersonnelStatusType.Assignment,
                            ProjectName = i % 2 == 0 ? "MRO-142" : "Yeni Hat",
                            ProjectCode = $"PRJ-{100 + i}",
                            CreatedAt = DateTime.UtcNow,
                        });
                    }
                }
                context.SaveChanges();
            }

            if (!context.Users.Any(user => user.KullaniciAdi == "tooluser"))
            {
                context.Users.Add(new User
                {
                    KullaniciAdi = "tooluser",
                    SifreHash = BCryptNet.HashPassword("ToolUser123!"),
                    Rol = "ToolUser",
                });
                context.SaveChanges();
            }
        }
    }
}
