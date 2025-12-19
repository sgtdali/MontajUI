using System.IO;
using System.Text;

namespace MontajUI.Desktop.Services;

public class InstructionPlanService
{
    private readonly string? _templatePath;

    public InstructionPlanService(string? templatePath = null)
    {
        _templatePath = ResolveTemplatePath(templatePath);
    }

    public async Task<InstructionPlanResult> GetInstructionPlanXmlAsync(
        string projectCode,
        string? montajKismi,
        string? makineBilgisi)
    {
        if (string.IsNullOrWhiteSpace(projectCode))
        {
            throw new InvalidOperationException("Project code is required.");
        }

        if (string.IsNullOrWhiteSpace(_templatePath) || !File.Exists(_templatePath))
        {
            throw new InvalidOperationException("Instruction plan template is missing.");
        }

        var content = await File.ReadAllTextAsync(_templatePath, Encoding.UTF8);
        var replaced = content.Replace("Slider ve Koç", projectCode.Trim());

        var fileName = $"instruction-plan-{projectCode.Trim().Replace(' ', '-')}.xml";
        return new InstructionPlanResult
        {
            FileName = fileName,
            XmlContent = replaced
        };
    }

    private static string? ResolveTemplatePath(string? explicitPath)
    {
        if (!string.IsNullOrWhiteSpace(explicitPath) && File.Exists(explicitPath))
        {
            return Path.GetFullPath(explicitPath);
        }

        var baseDir = AppContext.BaseDirectory;
        var candidate = Path.Combine(baseDir, "5.xml");
        if (File.Exists(candidate))
        {
            return candidate;
        }

        return null;
    }
}

public class InstructionPlanResult
{
    public string FileName { get; set; } = string.Empty;
    public string XmlContent { get; set; } = string.Empty;
}
