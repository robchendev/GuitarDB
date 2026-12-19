using System.Net;
using System.Threading.RateLimiting;
using Backend.Controllers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.ApplicationModels;
using Microsoft.AspNetCore.Mvc.ActionConstraints;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing.Patterns;
using Microsoft.Extensions.Options;

namespace Backend.RateLimiting;

public enum ApiRateLimitScope
{
  Lookup,
  Detail,
  Directory,
  SignIn,
  Registration
}

public sealed record ApiRateLimitMetadata(ApiRateLimitScope Scope);

public static class ApiRateLimits
{
  public static IServiceCollection AddApiRateLimiting(this IServiceCollection services)
  {
    services.AddOptions<ApiRateLimitOptions>()
      .BindConfiguration("RateLimiting")
      .ValidateDataAnnotations()
      .ValidateOnStart();
    services.AddControllers(options => options.Conventions.Add(new ApiRateLimitConvention()));
    services.AddSingleton(TimeProvider.System);
    services.AddSingleton<AccountEmailQuota>();
    services.AddSingleton<RegistrationQuota>();
    services.AddScoped<RegistrationReservation>();
    services.AddRateLimiter();
    services.AddOptions<RateLimiterOptions>().Configure<IOptions<ApiRateLimitOptions>>((options, configuredLimits) =>
    {
      var limits = configuredLimits.Value;
      options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
      options.OnRejected = (context, cancellationToken) => new ValueTask(
        WriteRejectionAsync(context.HttpContext,
          context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter) ? retryAfter : null,
          cancellationToken));
      options.GlobalLimiter = PartitionedRateLimiter.CreateChained(
        PartitionedRateLimiter.Create<HttpContext, string>(context =>
          Scope(context) == ApiRateLimitScope.Directory
            ? RateLimitPartition.GetConcurrencyLimiter(ClientIp(context), _ => new ConcurrencyLimiterOptions
            {
              PermitLimit = limits.DirectoryConcurrency,
              QueueLimit = 0
            })
            : RateLimitPartition.GetNoLimiter("unlimited")),
        Window(limits.Requests, context => IsApiRequest(context)
          && Scope(context) != ApiRateLimitScope.SignIn),
        Window(limits.DirectoryReads, context => Scope(context) == ApiRateLimitScope.Directory),
        Window(limits.DetailReads, context => Scope(context) == ApiRateLimitScope.Detail),
        Window(limits.SignIns.LongWindow, context => Scope(context) == ApiRateLimitScope.SignIn),
        Window(limits.SignIns.ShortWindow, context => Scope(context) == ApiRateLimitScope.SignIn));
    });
    return services;
  }

  public static IApplicationBuilder UseApiRateLimiting(this IApplicationBuilder app)
    => app.UseRateLimiter().UseMiddleware<RegistrationRateLimitMiddleware>();

  internal static ApiRateLimitScope? Scope(HttpContext context)
    => !IsApiRequest(context)
      ? null
      : context.GetEndpoint()?.Metadata.GetMetadata<ApiRateLimitMetadata>()?.Scope;

  private static bool IsApiRequest(HttpContext context)
    => !IsPreflightRequest(context) && context.Request.Path.StartsWithSegments("/api");

  private static bool IsPreflightRequest(HttpContext context)
    => HttpMethods.IsOptions(context.Request.Method) && context.Request.Headers.ContainsKey("Origin")
      && context.Request.Headers.ContainsKey("Access-Control-Request-Method");

  internal static string ClientIp(HttpContext context)
  {
    var address = context.Connection.RemoteIpAddress;
    if (address?.IsIPv4MappedToIPv6 == true) address = address.MapToIPv4();
    return (address ?? IPAddress.None).ToString();
  }

  internal static Task WriteRejectionAsync(HttpContext context, TimeSpan? retryAfter, CancellationToken cancellationToken)
  {
    context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
    var title = "You are being rate limited, try again later.";
    if (retryAfter.HasValue)
    {
      var seconds = Math.Max(0, Math.Ceiling(retryAfter.Value.TotalSeconds));
      var formattedSeconds = seconds.ToString(System.Globalization.CultureInfo.InvariantCulture);
      context.Response.Headers.RetryAfter = formattedSeconds;
      title = $"You are being rate limited, try again in {formattedSeconds} second{(seconds == 1 ? "" : "s")}.";
    }
    return context.Response.WriteAsJsonAsync(new
    {
      status = StatusCodes.Status429TooManyRequests,
      title
    }, cancellationToken);
  }

  private static PartitionedRateLimiter<HttpContext> Window(RateLimitWindow limit, Func<HttpContext, bool> applies)
    => PartitionedRateLimiter.Create<HttpContext, string>(context =>
      applies(context)
        ? RateLimitPartition.GetFixedWindowLimiter(ClientIp(context), _ => new FixedWindowRateLimiterOptions
        {
          PermitLimit = limit.Value,
          Window = limit.Window,
          QueueLimit = 0,
          AutoReplenishment = true
        })
        : RateLimitPartition.GetNoLimiter("unlimited"));
}

internal sealed class ApiRateLimitConvention : IApplicationModelConvention
{
  public void Apply(ApplicationModel application)
  {
    foreach (var controller in application.Controllers)
    {
      foreach (var action in controller.Actions)
      {
        foreach (var selector in action.Selectors)
        {
          ApiRateLimitScope? scope = null;
          if (controller.ControllerType == typeof(AccountController))
          {
            scope = action.ActionName switch
            {
              nameof(AccountController.Login) or nameof(AccountController.StartGoogle)
                or nameof(AccountController.RequestRegistrationEmail) or nameof(AccountController.Register)
                or nameof(AccountController.ForgotPassword) or nameof(AccountController.ResetPassword) => ApiRateLimitScope.SignIn,
              nameof(AccountController.VerifyRegistration) or nameof(AccountController.CompleteGoogle) => ApiRateLimitScope.Registration,
              _ => null
            };
          }
          else if (selector.ActionConstraints?.OfType<HttpMethodActionConstraint>()
            .Any(constraint => constraint.HttpMethods.Contains("GET")) == true
            && (action.Attributes.OfType<IAllowAnonymous>().Any() || controller.Attributes.OfType<IAllowAnonymous>().Any()))
          {
            var template = selector.AttributeRouteModel?.Template ?? "";
            var route = RoutePatternFactory.Parse(template);
            scope = (controller.ControllerType == typeof(CountriesController)
              && action.ActionName == nameof(CountriesController.GetAll)) || template is "lookup" or "specifications"
              ? ApiRateLimitScope.Lookup
              : template.Length == 0 || (controller.ControllerType == typeof(RevisionsController)
                && action.ActionName == nameof(RevisionsController.Recent))
                || template.EndsWith("/revisions", StringComparison.Ordinal)
                || template.EndsWith("/revisions/diff", StringComparison.Ordinal)
                ? ApiRateLimitScope.Directory
                : route.Parameters.Count > 0 ? ApiRateLimitScope.Detail : null;
          }
          if (scope.HasValue && !selector.EndpointMetadata.OfType<ApiRateLimitMetadata>().Any())
            selector.EndpointMetadata.Add(new ApiRateLimitMetadata(scope.Value));
        }
      }
    }
  }
}
