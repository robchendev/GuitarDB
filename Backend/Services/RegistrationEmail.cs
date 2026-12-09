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

  public Task<bool> SendPasswordResetAsync(string email, int userId, string token, CancellationToken cancellationToken)
  {
    var id = userId.ToString(System.Globalization.CultureInfo.InvariantCulture);
    var link = new Uri(options.PublicOrigin!, $"reset-password#userId={id}&token={Uri.EscapeDataString(token)}");
    return DeliverAsync(email, "Reset your GuitarDB password",
      $"Use this link to choose a new password. It expires in 30 minutes and can only be used once.\n\n{link}\n\nIf you didn't request this, ignore this email. Your password has not changed.",
      cancellationToken);
  }

  public Task<bool> SendExistingAccountAsync(string email, bool hasPassword, bool signupAttempt, CancellationToken cancellationToken)
  {
    var reason = signupAttempt
      ? "Someone tried to sign up for GuitarDB with your email address. You already have an account; no new account was created."
      : "Someone requested help signing in to your GuitarDB account.";
    var next = hasPassword
      ? $"Sign in as usual, or use Forgot password to request a reset link:\n\n{new Uri(options.PublicOrigin!, "forgot-password")}"
      : $"Your account uses Google. Sign in with Google instead; you cannot set a password through password recovery:\n\n{new Uri(options.PublicOrigin!, "signin")}";
    return DeliverAsync(email, signupAttempt ? "GuitarDB signup attempt" : "Signing in to GuitarDB",
      $"{reason}\n\n{next}\n\nIf this wasn't you, you can ignore this email. Your account has not changed.", cancellationToken);
  }

  private Task<bool> SendAsync(string email, string path, string verification, string? redirectUrl, CancellationToken cancellationToken)
  {
    if (!string.IsNullOrWhiteSpace(redirectUrl))
      path = QueryHelpers.AddQueryString(path, "redirectUrl", redirectUrl);
    var link = new Uri(options.PublicOrigin!, $"{path}#verify={Uri.EscapeDataString(verification)}");
    return DeliverAsync(email, "Verify your email for GuitarDB",
      $"Open this link in the browser where you started signing up. It expires in 30 minutes.\n\n{link}\n\nIf you didn't request this, you can ignore this email.",
      cancellationToken);
  }

  private async Task<bool> DeliverAsync(string email, string subject, string text, CancellationToken cancellationToken)
  {
    using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", options.ResendApiKey);
    request.Content = JsonContent.Create(new
    {
      options.From,
      To = new[] { email },
      Subject = subject,
      Text = text
    });
    try
    {
      using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
      if (response.IsSuccessStatusCode) return true;
      logger.LogWarning("Resend declined an account email (HTTP {Status}).", (int)response.StatusCode);
    }
    catch (HttpRequestException ex)
    {
      logger.LogWarning("Resend connection failed ({Reason}).", ex.HttpRequestError);
    }
    catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
    {
      logger.LogWarning("Resend timed out while sending an account email.");
    }
    return false;
  }
}
