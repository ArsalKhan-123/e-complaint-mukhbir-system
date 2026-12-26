using System.Net.Http.Headers;
using System.Text.Json;

namespace EComplaint.Api.Services;

public sealed record ClerkUserProfile(string UserId, string Email, string FullName);

public sealed class ClerkDirectoryService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<ClerkDirectoryService> _logger;

    public ClerkDirectoryService(
        HttpClient httpClient,
        IConfiguration configuration,
        ILogger<ClerkDirectoryService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<ClerkUserProfile?> GetUserAsync(
        string clerkUserId,
        CancellationToken cancellationToken = default)
    {
        var secretKey = _configuration["Clerk:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey) || string.IsNullOrWhiteSpace(clerkUserId))
        {
            return null;
        }

        try
        {
            using var request = new HttpRequestMessage(
                HttpMethod.Get,
                $"https://api.clerk.com/v1/users/{Uri.EscapeDataString(clerkUserId)}");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", secretKey);
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

            using var response = await _httpClient.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Clerk user lookup for {UserId} returned HTTP {StatusCode}.",
                    clerkUserId,
                    (int)response.StatusCode);
                return null;
            }

            var json = await response.Content.ReadAsStringAsync(cancellationToken);
            using var document = JsonDocument.Parse(json);
            var root = document.RootElement;

            var primaryEmailId = root.TryGetProperty("primary_email_address_id", out var primaryIdProp) &&
                                 primaryIdProp.ValueKind == JsonValueKind.String
                ? primaryIdProp.GetString()
                : null;

            var email = string.Empty;
            if (root.TryGetProperty("email_addresses", out var emails) && emails.ValueKind == JsonValueKind.Array)
            {
                foreach (var address in emails.EnumerateArray())
                {
                    var id = address.TryGetProperty("id", out var idProp) ? idProp.GetString() : null;
                    var value = address.TryGetProperty("email_address", out var emailProp)
                        ? emailProp.GetString()
                        : null;
                    if (string.IsNullOrWhiteSpace(value))
                    {
                        continue;
                    }

                    if (string.IsNullOrWhiteSpace(email) ||
                        (!string.IsNullOrWhiteSpace(primaryEmailId) && id == primaryEmailId))
                    {
                        email = value;
                    }
                }
            }

            var firstName = root.TryGetProperty("first_name", out var firstProp) ? firstProp.GetString() : null;
            var lastName = root.TryGetProperty("last_name", out var lastProp) ? lastProp.GetString() : null;
            var username = root.TryGetProperty("username", out var userProp) ? userProp.GetString() : null;
            var fullName = string.Join(" ", new[] { firstName, lastName }
                .Where(part => !string.IsNullOrWhiteSpace(part))).Trim();

            if (string.IsNullOrWhiteSpace(fullName))
            {
                fullName = !string.IsNullOrWhiteSpace(username)
                    ? username
                    : !string.IsNullOrWhiteSpace(email)
                        ? email.Split('@')[0]
                        : "Complainant";
            }

            return new ClerkUserProfile(clerkUserId, email, fullName);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(ex, "Clerk user lookup failed for {UserId}; falling back to token claims.", clerkUserId);
            return null;
        }
    }
}
