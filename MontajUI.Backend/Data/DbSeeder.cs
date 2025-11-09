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

            if (!context.MachineReservations.Any())
            {
                context.MachineReservations.AddRange(
                    new MachineReservation
                    {
                        MachineName = "HF-905 Line",
                        ProjectName = "MRO-142",
                        Location = "TR - Fabrika",
                        StartDate = DateTime.UtcNow.Date.AddDays(-2),
                        EndDate = DateTime.UtcNow.Date.AddDays(5),
                    },
                    new MachineReservation
                    {
                        MachineName = "HF-908 Line",
                        ProjectName = "HF-908 Devreye Alma",
                        Location = "US - Site B",
                        StartDate = DateTime.UtcNow.Date.AddDays(1),
                        EndDate = DateTime.UtcNow.Date.AddDays(7),
                    },
                    new MachineReservation
                    {
                        MachineName = "N615 Pres",
                        ProjectName = "Test Rig",
                        Location = "US - Site A",
                        StartDate = DateTime.UtcNow.Date.AddDays(-1),
                        EndDate = DateTime.UtcNow.Date.AddDays(3),
                    }
                );
                context.SaveChanges();
            }

            if (!context.SiteLogs.Any())
            {
                context.SiteLogs.AddRange(
                    new SiteLog
                    {
                        Date = DateTime.UtcNow.Date.AddDays(-1),
                        ProjectName = "MRO-142",
                        Location = "TR - Fabrika",
                        SiteManager = "Ahmet Uygur",
                        Summary = "Yeni hattin devreye alma testi tamamlandi.",
                        HasCriticalIssues = false,
                    },
                    new SiteLog
                    {
                        Date = DateTime.UtcNow.Date,
                        ProjectName = "HF-908 Devreye Alma",
                        Location = "US - Site B",
                        SiteManager = "Ceren Arslan",
                        Summary = "Sogutma hattinda basinc dususu izleniyor.",
                        HasCriticalIssues = true,
                    }
                );
                context.SaveChanges();
            }

            if (!context.Issues.Any())
            {
                context.Issues.AddRange(
                    new Issue
                    {
                        ProjectName = "MRO-142",
                        Category = "Technical",
                        Title = "Hidrolik sizdirmazlik testi",
                        Description = "Test rig devreye alimi esnasinda hafif sizinti tespit edildi.",
                        Responsible = "Berkay Demir",
                        Status = IssueStatus.Open,
                        DueDate = DateTime.UtcNow.Date.AddDays(4),
                    },
                    new Issue
                    {
                        ProjectName = "HF-908 Devreye Alma",
                        Category = "Supply",
                        Title = "Yedek parca gecikmesi",
                        Description = "US gumrukte kalan valf teslimati 3 gun gecikti.",
                        Responsible = "Ceren Arslan",
                        Status = IssueStatus.InProgress,
                        DueDate = DateTime.UtcNow.Date.AddDays(2),
                    }
                );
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
