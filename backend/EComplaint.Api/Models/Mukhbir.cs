namespace EComplaint.Api.Models;

public class Mukhbir : User
{
    public Mukhbir()
    {
        Role = "Mukhbir";
    }

    public override List<string> GetDashboardSections()
    {
        return new List<string>
        {
            "Pending Area Complaints",
            "Verify / Flag Incident",
            "Verification Audit History"
        };
    }
}