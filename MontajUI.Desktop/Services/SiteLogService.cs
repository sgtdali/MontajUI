using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using MontajUI.Desktop.Data;
using MontajUI.Desktop.Models;

namespace MontajUI.Desktop.Services;

public class SiteLogService
{
    private readonly DbContextOptions<AppDbContext> _dbOptions;

    public SiteLogService()
        : this(App.DbOptions)
    {
    }

    public SiteLogService(DbContextOptions<AppDbContext> dbOptions)
    {
        _dbOptions = dbOptions;
    }

    public async Task<List<SiteLog>> GetSiteLogsAsync(string? project, string? location, DateTime? startDate, DateTime? endDate)
    {
        await using var context = new AppDbContext(_dbOptions);

        var query = context.SiteLogs.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(project))
        {
            query = query.Where(log => log.ProjectName == project);
        }

        if (!string.IsNullOrWhiteSpace(location))
        {
            query = query.Where(log => log.Location == location);
        }

        if (startDate.HasValue)
        {
            query = query.Where(log => log.Date >= startDate.Value.Date);
        }

        if (endDate.HasValue)
        {
            query = query.Where(log => log.Date <= endDate.Value.Date);
        }

        return await query
            .OrderByDescending(log => log.Date)
            .ThenByDescending(log => log.SiteLogId)
            .ToListAsync();
    }

    public async Task<SiteLog> CreateSiteLogAsync(SiteLogRequest request)
    {
        ValidateRequest(request);

        await using var context = new AppDbContext(_dbOptions);

        var siteLog = new SiteLog
        {
            Date = request.Date.Date,
            ProjectName = request.ProjectName,
            Location = request.Location,
            SiteManager = request.SiteManager,
            Summary = request.Summary,
            HasCriticalIssues = request.HasCriticalIssues,
            CreatedAt = DateTime.UtcNow,
        };

        context.SiteLogs.Add(siteLog);
        await context.SaveChangesAsync();

        return siteLog;
    }

    private static void ValidateRequest(SiteLogRequest request)
    {
        if (request == null)
        {
            throw new InvalidOperationException("Request is required.");
        }

        var validationContext = new ValidationContext(request);
        Validator.ValidateObject(request, validationContext, validateAllProperties: true);
    }
}

public class SiteLogRequest
{
    [Required]
    public DateTime Date { get; set; }

    [Required]
    [MaxLength(200)]
    public string ProjectName { get; set; } = string.Empty;

    [MaxLength(160)]
    public string? Location { get; set; }

    [MaxLength(120)]
    public string? SiteManager { get; set; }

    [Required]
    [MaxLength(800)]
    public string Summary { get; set; } = string.Empty;

    public bool HasCriticalIssues { get; set; }
}
