using System;

namespace MontajUI.Desktop.Models;

public class InventorySnapshot
{
    public int Id { get; set; }
    public string PayloadJson { get; set; } = "[]";
    public DateTime UpdatedUtc { get; set; } = DateTime.UtcNow;
}
