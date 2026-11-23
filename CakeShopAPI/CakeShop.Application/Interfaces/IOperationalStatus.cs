namespace CakeShop.Application.Interfaces;
public sealed record OperationStatus(string State, DateTime? LastAttempt, DateTime? LastSuccess, string? LastError);
public interface IOperationalStatus
{
    OperationStatus Get(string operation);
    void Update(string operation, string state, string? error = null);
}
