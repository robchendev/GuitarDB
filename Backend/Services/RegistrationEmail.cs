using System.Net.Http.Headers;
using System.Net.Mail;
using System.Security.Cryptography;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.WebUtilities;

namespace Backend.Services;

public sealed class RegistrationEmail(
  IDataProtectionProvider dataProtection, HttpClient client, SignUpOptions options, ILogger<RegistrationEmail> logger)
{
  private readonly ITimeLimitedDataProtector protector =
    dataProtection.CreateProtector("GuitarDB.RegistrationEmail.v1").ToTimeLimitedDataProtector();

  internal static bool IsAddress(string email) => email.Length <= 254
    && !email.Contains(',') && !email.Contains(';')
    && MailAddress.TryCreate(email, out var address) && address.Address == email;

  public string CreateTicket(string email) => protector.Protect(email, TimeSpan.FromMinutes(30));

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

  public async Task<bool> SendAsync(string email, bool google, string? redirectUrl, CancellationToken cancellationToken)
  {
    var path = google ? "signin?google=complete" : "register";
    if (!string.IsNullOrWhiteSpace(redirectUrl))
      path = QueryHelpers.AddQueryString(path, "redirectUrl", redirectUrl);
    var link = new Uri(options.PublicOrigin!, $"{path}#verify={Uri.EscapeDataString(CreateTicket(email))}");
    using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", options.ResendApiKey);
    request.Content = JsonContent.Create(new
    {
      options.From,
      To = new[] { email },
      Subject = "Verify your email for GuitarDB",
      Text = $"Open this link to finish creating your GuitarDB account. It expires in 30 minutes.\n\n{link}\n\nIf you didn't request this, you can ignore this email."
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
