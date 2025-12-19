using System.IO;

namespace MontajUI.Desktop.Services;

public class MediaService
{
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
    private readonly string _mediaRoot;

    public MediaService()
        : this(GetDefaultMediaRoot())
    {
    }

    public MediaService(string mediaRoot)
    {
        _mediaRoot = mediaRoot;
    }

    public async Task<NodeImageUploadResponse> UploadNodeImageAsync(NodeImageUploadRequest request)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.FileName))
        {
            throw new InvalidOperationException("File name is required.");
        }

        if (string.IsNullOrWhiteSpace(request.Base64Data))
        {
            throw new InvalidOperationException("File payload is required.");
        }

        var extension = Path.GetExtension(request.FileName);
        if (string.IsNullOrWhiteSpace(extension) ||
            !AllowedExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Unsupported file format.");
        }

        var nodeUploadsFolder = Path.Combine(_mediaRoot, "uploads", "nodes");
        Directory.CreateDirectory(nodeUploadsFolder);

        var fileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
        var filePath = Path.Combine(nodeUploadsFolder, fileName);

        var bytes = DecodeBase64(request.Base64Data);
        await File.WriteAllBytesAsync(filePath, bytes);

        var relativePath = $"/uploads/nodes/{fileName}";
        return new NodeImageUploadResponse
        {
            RelativePath = relativePath,
            Url = $"https://appmedia{relativePath}"
        };
    }

    public static string GetDefaultMediaRoot()
    {
        var baseFolder = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        return Path.Combine(baseFolder, "MontajUI", "media");
    }

    private static byte[] DecodeBase64(string base64Data)
    {
        var trimmed = base64Data.Trim();
        var commaIndex = trimmed.IndexOf(',');
        if (commaIndex >= 0)
        {
            trimmed = trimmed[(commaIndex + 1)..];
        }

        return Convert.FromBase64String(trimmed);
    }
}

public class NodeImageUploadRequest
{
    public string FileName { get; set; } = string.Empty;
    public string Base64Data { get; set; } = string.Empty;
}

public class NodeImageUploadResponse
{
    public string Url { get; set; } = string.Empty;
    public string RelativePath { get; set; } = string.Empty;
}
