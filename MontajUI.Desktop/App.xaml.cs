using System;
using System.IO;
using System.Windows;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MontajUI.Desktop.Data;
using MontajUI.Desktop.Models;

namespace MontajUI.Desktop;

public partial class App : Application
{
    private const string DefaultDatabasePath = @"\\sunucu\Data\REPKON_ORTAK\Ortak\Tayfun_Vural\MontajUI\app.db";

    public static string ConnectionString { get; private set; } = string.Empty;
    public static DbContextOptions<AppDbContext> DbOptions { get; private set; } =
        new DbContextOptionsBuilder<AppDbContext>().Options;
    public static string MediaRoot { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "MontajUI",
        "media");

    protected override void OnStartup(StartupEventArgs e)
    {
        InitializeDatabase();
        base.OnStartup(e);
    }

    private static void InitializeDatabase()
    {
        Directory.CreateDirectory(MediaRoot);

        var dbPath = Environment.GetEnvironmentVariable("MONTAJUI_DB_PATH");
        if (string.IsNullOrWhiteSpace(dbPath))
        {
            dbPath = DefaultDatabasePath;
        }

        var zDriveMissing = !Directory.Exists(@"Z:\");
        var usedFallback = false;
        if (zDriveMissing && dbPath.StartsWith(@"Z:\", StringComparison.OrdinalIgnoreCase))
        {
            dbPath = DefaultDatabasePath;
            usedFallback = true;
        }

        if (zDriveMissing)
        {
            var message = usedFallback
                ? $"Z: ağ sürücüsü bulunamadı. Veritabanı yolu yerel geliştirme yoluna alındı:\n{dbPath}\nAğ yolunu kullanmak için Z: sürücüsünü bağlayın veya MONTAJUI_DB_PATH ayarlayın."
                : $"Z: ağ sürücüsü bulunamadı. Veritabanı yolu:\n{dbPath}\nAğ yolunu kullanmak için Z: sürücüsünü bağlayın veya MONTAJUI_DB_PATH ayarlayın.";
            MessageBox.Show(message, "MontajUI", MessageBoxButton.OK, MessageBoxImage.Warning);
        }

        var dataFolder = Path.GetDirectoryName(dbPath) ?? AppContext.BaseDirectory;
        Directory.CreateDirectory(dataFolder);

        var backupsFolder = Path.Combine(dataFolder, ".backups");
        Directory.CreateDirectory(backupsFolder);
        TryHideFolder(backupsFolder);

        TryCreateDailyBackup(dbPath, backupsFolder);

        ConnectionString = BuildConnectionString(dbPath);
        DbOptions = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(ConnectionString)
            .Options;

        using var context = new AppDbContext(DbOptions);
        context.Database.Migrate();
        context.Database.ExecuteSqlRaw("PRAGMA journal_mode=WAL;");
        EnsureAdminUser(context);
    }

    private static void TryCreateDailyBackup(string dbPath, string backupsFolder)
    {
        if (!File.Exists(dbPath))
        {
            return;
        }

        var backupName = $"app-{DateTime.Today:yyyyMMdd}.db";
        var backupPath = Path.Combine(backupsFolder, backupName);
        if (File.Exists(backupPath))
        {
            return;
        }

        using var connection = new SqliteConnection(BuildConnectionString(dbPath));
        connection.Open();
        using var command = connection.CreateCommand();
        command.CommandText = $"VACUUM INTO '{EscapeSqlitePath(backupPath)}';";
        command.ExecuteNonQuery();
    }

    private static string BuildConnectionString(string dbPath)
    {
        var builder = new SqliteConnectionStringBuilder
        {
            DataSource = dbPath,
            Mode = SqliteOpenMode.ReadWriteCreate,
            Cache = SqliteCacheMode.Shared
        };

        return builder.ToString();
    }

    private static void TryHideFolder(string folderPath)
    {
        try
        {
            var attributes = File.GetAttributes(folderPath);
            if ((attributes & FileAttributes.Hidden) == 0)
            {
                File.SetAttributes(folderPath, attributes | FileAttributes.Hidden);
            }
        }
        catch
        {
            // Best-effort only.
        }
    }

    private static string EscapeSqlitePath(string path)
    {
        return path.Replace("'", "''");
    }

    private static void EnsureAdminUser(AppDbContext context)
    {
        var hasAdmin = context.Users.Any(user =>
            user.KullaniciAdi == "admin" || user.KullaniciAdi == "Admin");
        if (hasAdmin)
        {
            return;
        }

        var adminUser = new User
        {
            KullaniciAdi = "admin",
            SifreHash = BCrypt.Net.BCrypt.HashPassword("admin"),
            Rol = "Admin"
        };

        context.Users.Add(adminUser);
        context.SaveChanges();
    }
}
