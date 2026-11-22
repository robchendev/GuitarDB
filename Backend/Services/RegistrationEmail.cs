using System.Net.Http.Headers;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.WebUtilities;

namespace Backend.Services;

public sealed record PendingRegistration(string Id, string Email, string Username, string PasswordHash);

public sealed class RegistrationEmail(
  IDataProtectionProvider dataProtection, HttpClient client, SignUpOptions options, ILogger<RegistrationEmail> logger)
{
  internal static TimeSpan Lifetime => TimeSpan.FromMinutes(30);

  private readonly ITimeLimitedDataProtector protector =
    dataProtection.CreateProtector("GuitarDB.RegistrationEmail.v1").ToTimeLimitedDataProtector();
  private readonly ITimeLimitedDataProtector pendingProtector =
    dataProtection.CreateProtector("GuitarDB.PendingRegistration.v1").ToTimeLimitedDataProtector();

  internal static bool IsAddress(string email) => email.Length <= 254
    && !email.Contains(',') && !email.Contains(';')
    && MailAddress.TryCreate(email, out var address) && address.Address == email;

  public string CreateTicket(string email) => protector.Protect(email, Lifetime);

  public string ProtectPending(PendingRegistration pending)
    => pendingProtector.Protect(JsonSerializer.Serialize(pending), Lifetime);

  public PendingRegistration? ReadPending(string cookie)
  {
    try
    {
      return JsonSerializer.Deserialize<PendingRegistration>(pendingProtector.Unprotect(cookie));
    }
    catch (Exception ex) when (ex is CryptographicException or FormatException)
    {
      return null;
    }
  }

  public string? ReadTicket(string ticket)
  {
    try
    {
      return protector.Unprotect(ticket);
    }
    catch (Exception ex) when (ex is CryptographicException or FormatException)
    {
      return null;
    }
  }

  public Task<bool> SendGoogleAsync(string email, string? redirectUrl, CancellationToken cancellationToken)
    => SendAsync(email, "signin?google=complete", CreateTicket(email), redirectUrl, cancellationToken);

  public Task<bool> SendSignupAsync(PendingRegistration pending, string? redirectUrl, CancellationToken cancellationToken)
    => SendAsync(pending.Email, "register", pending.Id, redirectUrl, cancellationToken);

  private async Task<bool> SendAsync(string email, string path, string verification, string? redirectUrl, CancellationToken cancellationToken)
  {
    if (!string.IsNullOrWhiteSpace(redirectUrl))
      path = QueryHelpers.AddQueryString(path, "redirectUrl", redirectUrl);
    var link = new Uri(options.PublicOrigin!, $"{path}#verify={Uri.EscapeDataString(verification)}");
    using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", options.ResendApiKey);
    request.Content = JsonContent.Create(new
    {
      options.From,
      To = new[] { email },
      Subject = "Verify your email for GuitarDB",
      Text = $"Open this link in the browser where you started signing up. It expires in 30 minutes.\n\n{link}\n\nIf you didn't request this, you can ignore this email."
    });
    try
    {
      using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
      if (response.IsSuccessStatusCode) return true;
      logger.LogWarning("Resend declined a registration email (HTTP {Status}).", (int)response.StatusCode);
    }
    catch (HttpRequestException ex)
    {
      logger.LogWarning("Resend connection failed ({Reason}).", ex.HttpRequestError);
    }
    catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
    {
      logger.LogWarning("Resend timed out while sending a registration email.");
    }
    return false;
  }
}
