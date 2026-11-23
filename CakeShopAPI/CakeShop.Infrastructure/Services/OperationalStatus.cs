using System.Collections.Concurrent;
using CakeShop.Application.Interfaces;
namespace CakeShop.Infrastructure.Services;
public sealed class OperationalStatus : IOperationalStatus
{
    private readonly ConcurrentDictionary<string, OperationStatus> _status = new();
    public OperationStatus Get(string operation) => _status.GetValueOrDefault(operation) ?? new("not-run",null,null,null);
    public void Update(string operation, string state, string? error = null) => _status.AddOrUpdate(operation,
        _ => Next(new("not-run",null,null,null),state,error), (_, previous) => Next(previous,state,error));
    private static OperationStatus Next(OperationStatus previous, string state, string? error) => new(state,
        state=="running"?DateTime.UtcNow:previous.LastAttempt,
        state=="succeeded"?DateTime.UtcNow:previous.LastSuccess,error);
}
