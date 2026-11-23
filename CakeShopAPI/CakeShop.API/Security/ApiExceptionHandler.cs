using CakeShop.Application.Services;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
namespace CakeShop.API.Security;

public sealed class ApiExceptionHandler(ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception error, CancellationToken cancellationToken)
    {
        var (status, message) = error switch
        {
            DomainException domain => (domain.StatusCode, domain.Message),
            SqliteException { SqliteErrorCode: 5 or 6 } => (503, "Database is busy. Retry shortly using the same idempotency key."),
            SqliteException { SqliteErrorCode: 19 } => (409, "The change conflicts with existing data."),
            _ => (500, "An unexpected error occurred. Contact support with the trace ID.")
        };
        if (status == 500) logger.LogError(error, "Request failed. Trace {TraceId}", context.TraceIdentifier);
        context.Response.StatusCode = status;
        if (status == 503) context.Response.Headers.RetryAfter = "1";
        await context.Response.WriteAsJsonAsync(new ProblemDetails {
            Status = status, Title = message, Extensions = { ["traceId"] = context.TraceIdentifier }
        }, options: null, contentType: "application/problem+json", cancellationToken: cancellationToken);
        return true;
    }
}
