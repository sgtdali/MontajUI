using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using MontajUI.Desktop.Data;
using MontajUI.Desktop.Models;

namespace MontajUI.Desktop.Services;

public class IssueService
{
    private readonly DbContextOptions<AppDbContext> _dbOptions;

    public IssueService()
        : this(App.DbOptions)
    {
    }

    public IssueService(DbContextOptions<AppDbContext> dbOptions)
    {
        _dbOptions = dbOptions;
    }

    public async Task<List<Issue>> GetIssuesAsync(string? project, IssueStatus? status, string? responsible)
    {
        await using var context = new AppDbContext(_dbOptions);

        var query = context.Issues.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(project))
        {
            query = query.Where(issue => issue.ProjectName == project);
        }

        if (status.HasValue)
        {
            query = query.Where(issue => issue.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(responsible))
        {
            query = query.Where(issue => issue.Responsible.Contains(responsible));
        }

        return await query
            .OrderBy(issue => issue.Status)
            .ThenBy(issue => issue.DueDate)
            .ToListAsync();
    }

    public async Task<Issue> CreateIssueAsync(IssueRequest request)
    {
        ValidateRequest(request);

        await using var context = new AppDbContext(_dbOptions);

        var issue = new Issue
        {
            ProjectName = request.ProjectName,
            Category = request.Category,
            Title = request.Title,
            Description = request.Description,
            Responsible = request.Responsible,
            Status = request.Status,
            DueDate = request.DueDate.Date,
            CreatedAt = DateTime.UtcNow,
        };

        context.Issues.Add(issue);
        await context.SaveChangesAsync();

        return issue;
    }

    private static void ValidateRequest(IssueRequest request)
    {
        if (request == null)
        {
            throw new InvalidOperationException("Request is required.");
        }

        var validationContext = new ValidationContext(request);
        Validator.ValidateObject(request, validationContext, validateAllProperties: true);
    }
}

public class IssueRequest
{
    [Required]
    [MaxLength(200)]
    public string ProjectName { get; set; } = string.Empty;

    [MaxLength(120)]
    public string Category { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(2000)]
    public string Description { get; set; } = string.Empty;

    [MaxLength(120)]
    public string Responsible { get; set; } = string.Empty;

    [Required]
    public IssueStatus Status { get; set; } = IssueStatus.Open;

    public DateTime DueDate { get; set; }
}
