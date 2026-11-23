using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

public class UserRepository : IUserRepository
{
    private readonly ISqliteConnectionFactory _factory;
    public UserRepository(ISqliteConnectionFactory factory) => _factory = factory;

    public async Task<List<User>> GetAllAsync(bool includeInactive = false)
    {
        using var connection = _factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = includeInactive
            ? "SELECT * FROM users ORDER BY name;"
            : "SELECT * FROM users WHERE is_active = 1 ORDER BY name;";

        using var reader = await cmd.ExecuteReaderAsync();
        var result = new List<User>();
        while (await reader.ReadAsync())
            result.Add(Map(reader));
        return result;
    }

    public async Task<User?> GetByIdAsync(string id)
    {
        using var connection = _factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT * FROM users WHERE id = $id;";
        cmd.Parameters.AddWithValue("$id", id);
        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Map(reader) : null;
    }

    public async Task<User?> GetByEmailAsync(string email)
    {
        using var connection = _factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        var clean = (email ?? string.Empty).Trim();
        cmd.CommandText = "SELECT * FROM users WHERE LOWER(email) = LOWER($email) LIMIT 1;";
        cmd.Parameters.AddWithValue("$email", clean);
        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Map(reader) : null;
    }

    public async Task AddAsync(User user)
    {
        using var connection = _factory.CreateConnection();
        using var tx = connection.BeginTransaction(deferred: false);
        user.UserCode = ReferenceCodes.Next(connection, tx, "users");
        using var cmd = connection.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = @"
            INSERT INTO users (id, shop_id, user_code, name, email, pin_hash, password_hash, credential_reset_required, role, is_active, created_at)
            VALUES ($id, $shopId, $userCode, $name, $email, $pin, $pwd, $reset, $role, $active, $created);";
        cmd.Parameters.AddWithValue("$id", user.Id);
        cmd.Parameters.AddWithValue("$userCode", user.UserCode);
        cmd.Parameters.AddWithValue("$shopId", (object?)user.ShopId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$name", user.Name);
        cmd.Parameters.AddWithValue("$email", (object?)user.Email ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$pin", user.PinHash);
        cmd.Parameters.AddWithValue("$reset", user.CredentialResetRequired ? 1 : 0);
        cmd.Parameters.AddWithValue("$pwd", (object?)user.PasswordHash ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$role", user.Role);
        cmd.Parameters.AddWithValue("$active", user.IsActive ? 1 : 0);
        cmd.Parameters.AddWithValue("$created", user.CreatedAt.ToString("o"));
        await cmd.ExecuteNonQueryAsync();
        tx.Commit();
    }

    public async Task UpdateAsync(User user)
    {
        using var connection = _factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = @"
            UPDATE users SET
                shop_id = $shopId,
                name = $name,
                email = $email,
                pin_hash = $pin,
                password_hash = $pwd,
                role = $role,
                is_active = $active,
                last_login = $lastLogin
            WHERE id = $id;";
        cmd.Parameters.AddWithValue("$id", user.Id);
        cmd.Parameters.AddWithValue("$shopId", (object?)user.ShopId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$name", user.Name);
        cmd.Parameters.AddWithValue("$email", (object?)user.Email ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$pin", user.PinHash);
        cmd.Parameters.AddWithValue("$pwd", (object?)user.PasswordHash ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$role", user.Role);
        cmd.Parameters.AddWithValue("$active", user.IsActive ? 1 : 0);
        cmd.Parameters.AddWithValue("$lastLogin", user.LastLogin.HasValue ? user.LastLogin.Value.ToString("o") : (object)DBNull.Value);
        await cmd.ExecuteNonQueryAsync();
    }

    public async Task DeleteAsync(string id)
    {
        using var connection = _factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "UPDATE users SET is_active=0 WHERE id=$id AND is_active=1 AND (role<>'owner' OR (SELECT COUNT(*) FROM users WHERE shop_id=(SELECT shop_id FROM users WHERE id=$id) AND role='owner' AND is_active=1)>1);";
        cmd.Parameters.AddWithValue("$id", id);
        await cmd.ExecuteNonQueryAsync();
    }

    private static User Map(SqliteDataReader r) => new()
    {
        Id = r.GetString(r.GetOrdinal("id")),
        UserCode = r.IsDBNull(r.GetOrdinal("user_code")) ? null : r.GetString(r.GetOrdinal("user_code")),
        ShopId = r.IsDBNull(r.GetOrdinal("shop_id")) ? null : r.GetString(r.GetOrdinal("shop_id")),
        Name = r.GetString(r.GetOrdinal("name")),
        Email = r.IsDBNull(r.GetOrdinal("email")) ? null : r.GetString(r.GetOrdinal("email")),
        PinHash = r.GetString(r.GetOrdinal("pin_hash")),
        PasswordHash = r.IsDBNull(r.GetOrdinal("password_hash")) ? null : r.GetString(r.GetOrdinal("password_hash")),
        CredentialResetRequired = r.GetInt32(r.GetOrdinal("credential_reset_required")) != 0,
        Role = r.GetString(r.GetOrdinal("role")),
        IsActive = r.GetInt32(r.GetOrdinal("is_active")) == 1,
        LastLogin = r.IsDBNull(r.GetOrdinal("last_login")) ? null : CakeShop.Application.Services.BusinessTime.ParseUtc(r.GetString(r.GetOrdinal("last_login"))),
        CreatedAt = CakeShop.Application.Services.BusinessTime.ParseUtc(r.GetString(r.GetOrdinal("created_at")))
    };
}
