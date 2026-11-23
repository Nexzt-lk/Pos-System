namespace CakeShop.Application.Services;

public class DomainException(string message, int statusCode = 400) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}
public sealed class NotFoundException(string message) : DomainException(message, 404);
public sealed class ConflictException(string message) : DomainException(message, 409);
