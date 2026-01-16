using System;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace MontajUI.Desktop.Data;

public class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    private const string DefaultDatabasePath = @"\\sunucu\Data\REPKON_ORTAK\Ortak\Tayfun_Vural\MontajUI\app.db";

    public AppDbContext CreateDbContext(string[] args)
    {
        var dbPath = Environment.GetEnvironmentVariable("MONTAJUI_DB_PATH");
        if (string.IsNullOrWhiteSpace(dbPath))
        {
            dbPath = DefaultDatabasePath;
        }

        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
        optionsBuilder.UseSqlite($"Data Source={dbPath}");

        return new AppDbContext(optionsBuilder.Options);
    }
}
