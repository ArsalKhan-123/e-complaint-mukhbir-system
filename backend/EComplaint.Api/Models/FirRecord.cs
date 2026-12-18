namespace EComplaint.Api.Models;

public class FirRecord
{
    public int FirId { get; set; }
    public string FirNumber { get; set; } = string.Empty;
    public int ComplaintId { get; set; }
    public int? VerifiedByMukhbirId { get; set; }
    public string? StationInstruction { get; set; }
    public DateTime RegisteredAt { get; set; }
}