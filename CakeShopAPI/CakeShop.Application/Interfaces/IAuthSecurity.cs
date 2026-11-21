namespace CakeShop.Application.Interfaces;
public interface IAuthSecurity
{
    bool TryAttempt(string key);
    void Audit(string? userId, string outcome);
    void ClearAttempts(string key);
}
