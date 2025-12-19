using System;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using MontajUI.Desktop.Data;
using MontajUI.Desktop.Models;

const string DefaultSqlitePath = @"C:\Users\tvural.REPKON\Desktop\MontajUI\app.db";
const string SqlServerEnvVar = "MONTAJUI_SQLSERVER";
const string SqliteEnvVar = "MONTAJUI_DB_PATH";

var sqlServerConnection = GetArgValue(args, "--sql")
    ?? Environment.GetEnvironmentVariable(SqlServerEnvVar)
    ?? TryGetBackendConnectionString();

if (string.IsNullOrWhiteSpace(sqlServerConnection))
{
    Console.WriteLine("SQL Server baglanti bilgisi bulunamadi.");
    Console.WriteLine("Parametre ile verin: --sql \"<connection string>\"");
    Console.WriteLine($"Veya ortam degiskeni ayarlayin: {SqlServerEnvVar}");
    return;
}

var sqlitePath = GetArgValue(args, "--sqlite")
    ?? Environment.GetEnvironmentVariable(SqliteEnvVar)
    ?? DefaultSqlitePath;

var sqliteDir = Path.GetDirectoryName(sqlitePath);
if (!string.IsNullOrWhiteSpace(sqliteDir))
{
    Directory.CreateDirectory(sqliteDir);
}

var clean = !HasArg(args, "--no-clean");
var force = HasArg(args, "--force");

Console.WriteLine("MontajUI migrator basliyor...");
Console.WriteLine($"Kaynak (SQL Server): {sqlServerConnection}");
Console.WriteLine($"Hedef  (SQLite): {sqlitePath}");
Console.WriteLine(clean ? "Hedef veri temizleme: acik" : "Hedef veri temizleme: kapali");

var sourceOptions = new DbContextOptionsBuilder<AppDbContext>()
    .UseSqlServer(sqlServerConnection)
    .Options;

var destOptions = new DbContextOptionsBuilder<AppDbContext>()
    .UseSqlite($"Data Source={sqlitePath}")
    .Options;

await using var source = new AppDbContext(sourceOptions);
await using var dest = new AppDbContext(destOptions);

await dest.Database.MigrateAsync();
await dest.Database.ExecuteSqlRawAsync("PRAGMA journal_mode=WAL;");
await dest.Database.ExecuteSqlRawAsync("PRAGMA foreign_keys=OFF;");

if (clean)
{
    var hasData = await dest.Users.AnyAsync()
        || await dest.Projects.AnyAsync()
        || await dest.EquipmentItems.AnyAsync();

    if (hasData && !force)
    {
        Console.Write("SQLite veritabaninda veri var. Silip yeniden aktarilsin mi? (y/N): ");
        var response = Console.ReadLine();
        if (!string.Equals(response, "y", StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(response, "yes", StringComparison.OrdinalIgnoreCase))
        {
            Console.WriteLine("Islem iptal edildi.");
            return;
        }
    }

    await ClearTablesAsync(dest);
}

dest.ChangeTracker.AutoDetectChangesEnabled = false;

await CopyTableAsync("Users", source, dest, ctx => ctx.Users);
await CopyTableAsync("Suppliers", source, dest, ctx => ctx.Suppliers);
await CopyTableAsync("Locations", source, dest, ctx => ctx.Locations);
await CopyTableAsync("InventoryLocations", source, dest, ctx => ctx.InventoryLocations);
await CopyTableAsync("EquipmentItems", source, dest, ctx => ctx.EquipmentItems);
await CopyTableAsync("Personnel", source, dest, ctx => ctx.Personnel);
await CopyTableAsync("Projects", source, dest, ctx => ctx.Projects);
await CopyTableAsync("Nodes", source, dest, ctx => ctx.Nodes);
await CopyTableAsync("Edges", source, dest, ctx => ctx.Edges);
await CopyTableAsync("Instructions", source, dest, ctx => ctx.Instructions);
await CopyTableAsync("InventoryAssignments", source, dest, ctx => ctx.InventoryAssignments);
await CopyTableAsync("InventoryMovements", source, dest, ctx => ctx.InventoryMovements);
await CopyTableAsync("ItemLocationStocks", source, dest, ctx => ctx.ItemLocationStocks);
await CopyTableAsync("InventoryCountSessions", source, dest, ctx => ctx.InventoryCountSessions);
await CopyTableAsync("InventoryCountLines", source, dest, ctx => ctx.InventoryCountLines);
await CopyTableAsync("Issues", source, dest, ctx => ctx.Issues);
await CopyTableAsync("SiteLogs", source, dest, ctx => ctx.SiteLogs);
await CopyTableAsync("DailyStatuses", source, dest, ctx => ctx.DailyStatuses);

await dest.Database.ExecuteSqlRawAsync("PRAGMA foreign_keys=ON;");

Console.WriteLine("Aktarim tamamlandi.");

static async Task CopyTableAsync<TEntity>(
    string label,
    AppDbContext source,
    AppDbContext dest,
    Func<AppDbContext, DbSet<TEntity>> selector)
    where TEntity : class
{
    var sourceSet = selector(source);
    var destSet = selector(dest);

    var items = await sourceSet.AsNoTracking().ToListAsync();
    Console.WriteLine($"{label}: {items.Count} kayit aktariliyor...");

    if (items.Count == 0)
    {
        return;
    }

    destSet.AddRange(items);
    await dest.SaveChangesAsync();
    dest.ChangeTracker.Clear();
}

static async Task ClearTablesAsync(AppDbContext dest)
{
    await ClearTableAsync<InventoryCountLine>(dest);
    await ClearTableAsync<InventoryCountSession>(dest);
    await ClearTableAsync<ItemLocationStock>(dest);
    await ClearTableAsync<InventoryMovement>(dest);
    await ClearTableAsync<InventoryAssignment>(dest);
    await ClearTableAsync<InventoryLocation>(dest);
    await ClearTableAsync<Edge>(dest);
    await ClearTableAsync<Node>(dest);
    await ClearTableAsync<DailyStatus>(dest);
    await ClearTableAsync<SiteLog>(dest);
    await ClearTableAsync<Issue>(dest);
    await ClearTableAsync<Instruction>(dest);
    await ClearTableAsync<Project>(dest);
    await ClearTableAsync<Personnel>(dest);
    await ClearTableAsync<EquipmentItem>(dest);
    await ClearTableAsync<Location>(dest);
    await ClearTableAsync<Supplier>(dest);
    await ClearTableAsync<User>(dest);
}

static async Task ClearTableAsync<TEntity>(DbContext context) where TEntity : class
{
    var tableName = context.Model.FindEntityType(typeof(TEntity))?.GetTableName();
    if (string.IsNullOrWhiteSpace(tableName))
    {
        return;
    }

    await context.Database.ExecuteSqlRawAsync($"DELETE FROM \"{tableName}\";");
}

static bool HasArg(string[] args, string key)
{
    return args.Any(arg => string.Equals(arg, key, StringComparison.OrdinalIgnoreCase));
}

static string? GetArgValue(string[] args, string key)
{
    var prefix = key + "=";
    foreach (var arg in args)
    {
        if (arg.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
        {
            return arg.Substring(prefix.Length).Trim('"');
        }
    }

    for (var i = 0; i < args.Length; i++)
    {
        if (!string.Equals(args[i], key, StringComparison.OrdinalIgnoreCase))
        {
            continue;
        }

        if (i + 1 < args.Length)
        {
            return args[i + 1].Trim('"');
        }
    }

    return null;
}

static string? TryGetBackendConnectionString()
{
    var directory = new DirectoryInfo(Directory.GetCurrentDirectory());
    while (directory != null)
    {
        var candidate = Path.Combine(directory.FullName, "MontajUI.Backend", "appsettings.json");
        if (File.Exists(candidate))
        {
            return ReadConnectionString(candidate);
        }

        directory = directory.Parent;
    }

    return null;
}

static string? ReadConnectionString(string appsettingsPath)
{
    try
    {
        var json = File.ReadAllText(appsettingsPath);
        using var doc = JsonDocument.Parse(json);
        if (!doc.RootElement.TryGetProperty("ConnectionStrings", out var connStrings))
        {
            return null;
        }

        if (connStrings.TryGetProperty("DefaultConnection", out var defaultConn))
        {
            return defaultConn.GetString();
        }
    }
    catch
    {
        return null;
    }

    return null;
}
