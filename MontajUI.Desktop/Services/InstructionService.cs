using Microsoft.EntityFrameworkCore;
using MontajUI.Desktop.Data;
using MontajUI.Desktop.Models;

namespace MontajUI.Desktop.Services;

public class InstructionService
{
    private readonly DbContextOptions<AppDbContext> _dbOptions;

    public InstructionService()
        : this(App.DbOptions)
    {
    }

    public InstructionService(DbContextOptions<AppDbContext> dbOptions)
    {
        _dbOptions = dbOptions;
    }

    public async Task<List<Instruction>> GetInstructionsAsync()
    {
        await using var context = new AppDbContext(_dbOptions);

        return await context.Instructions
            .OrderByDescending(i => i.OlusturmaTarihi)
            .ThenBy(i => i.TalimatNo)
            .ToListAsync();
    }

    public async Task<Instruction?> GetInstructionAsync(int id)
    {
        await using var context = new AppDbContext(_dbOptions);
        return await context.Instructions.FindAsync(id);
    }

    public async Task<Instruction> CreateInstructionAsync(InstructionRequest request)
    {
        if (request == null ||
            string.IsNullOrWhiteSpace(request.TalimatNo) ||
            string.IsNullOrWhiteSpace(request.TalimatAdi))
        {
            throw new InvalidOperationException("Talimat no ve adi zorunludur.");
        }

        await using var context = new AppDbContext(_dbOptions);

        var instruction = new Instruction
        {
            TalimatNo = request.TalimatNo.Trim(),
            TalimatAdi = request.TalimatAdi.Trim(),
            OlusturmaTarihi = DateTime.UtcNow,
            Olusturan = string.IsNullOrWhiteSpace(request.Actor) ? Environment.UserName : request.Actor.Trim()
        };

        context.Instructions.Add(instruction);
        await context.SaveChangesAsync();

        return instruction;
    }

    public async Task UpdateInstructionAsync(int id, InstructionRequest request)
    {
        if (request == null ||
            string.IsNullOrWhiteSpace(request.TalimatNo) ||
            string.IsNullOrWhiteSpace(request.TalimatAdi))
        {
            throw new InvalidOperationException("Talimat no ve adi zorunludur.");
        }

        await using var context = new AppDbContext(_dbOptions);
        var existing = await context.Instructions.FindAsync(id);
        if (existing == null)
        {
            throw new InvalidOperationException("Instruction not found.");
        }

        existing.TalimatNo = request.TalimatNo.Trim();
        existing.TalimatAdi = request.TalimatAdi.Trim();

        await context.SaveChangesAsync();
    }

    public async Task DeleteInstructionAsync(int id)
    {
        await using var context = new AppDbContext(_dbOptions);
        var existing = await context.Instructions.FindAsync(id);
        if (existing == null)
        {
            throw new InvalidOperationException("Instruction not found.");
        }

        context.Instructions.Remove(existing);
        await context.SaveChangesAsync();
    }
}

public class InstructionRequest
{
    public string TalimatNo { get; set; } = string.Empty;
    public string TalimatAdi { get; set; } = string.Empty;
    public string? Actor { get; set; }
}
