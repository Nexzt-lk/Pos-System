using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;
namespace CakeShop.Infrastructure.Services;
public class AuthSecurity : IAuthSecurity
{
    private readonly ISqliteConnectionFactory _factory;
    public AuthSecurity(ISqliteConnectionFactory factory) => _factory = factory;
    public static void Migrate(SqliteConnection connection)
    {
        using var tx = connection.BeginTransaction();
        void Run(string sql) { using var cmd = connection.CreateCommand(); cmd.Transaction = tx; cmd.CommandText = sql; cmd.ExecuteNonQuery(); }
        using (var check = connection.CreateCommand())
        {
            check.Transaction = tx; check.CommandText = "SELECT COUNT(*) FROM pragma_table_info('users') WHERE name='credential_reset_required'";
            if (Convert.ToInt32(check.ExecuteScalar()) == 0) Run("ALTER TABLE users ADD COLUMN credential_reset_required INTEGER NOT NULL DEFAULT 1");
        }
        Run("CREATE TABLE IF NOT EXISTS auth_limits (key TEXT PRIMARY KEY, started INTEGER NOT NULL, attempts INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS auth_audit (id TEXT PRIMARY KEY, occurred_at TEXT NOT NULL, user_id TEXT, event TEXT NOT NULL, source TEXT NOT NULL);");
        var rows = new List<(string Id, string Pin, string? Password)>();
        using (var read = connection.CreateCommand())
        {
            read.Transaction = tx; read.CommandText = "SELECT id,pin_hash,password_hash FROM users";
            using var r = read.ExecuteReader();
            while (r.Read()) rows.Add((r.GetString(0), r.GetString(1), r.IsDBNull(2) ? null : r.GetString(2)));
        }
        bool Adaptive(string? value) => CredentialHash.IsHash(value) || (value != null && System.Text.RegularExpressions.Regex.IsMatch(value, @"^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$"));
        foreach (var row in rows)
        {
            if (Adaptive(row.Pin) && (row.Password == null || Adaptive(row.Password))) continue;
            string ConvertHash(string value) => Adaptive(value) ? value : CredentialHash.Hash(value);
            using var cmd = connection.CreateCommand(); cmd.Transaction = tx;
            cmd.CommandText = "UPDATE users SET pin_hash=$pin,password_hash=$password,credential_reset_required=1 WHERE id=$id; INSERT INTO auth_audit VALUES ($audit,$now,$id,'migration_reset_required','api');";
            cmd.Parameters.AddWithValue("$pin", ConvertHash(row.Pin)); cmd.Parameters.AddWithValue("$password", row.Password == null ? DBNull.Value : (object)ConvertHash(row.Password));
            cmd.Parameters.AddWithValue("$id", row.Id); cmd.Parameters.AddWithValue("$audit", Guid.NewGuid().ToString()); cmd.Parameters.AddWithValue("$now", DateTime.UtcNow.ToString("o")); cmd.ExecuteNonQuery();
        }
        tx.Commit();
    }
    public bool TryAttempt(string key)
    {
        using var conn = _factory.CreateConnection(); using var tx = conn.BeginTransaction();
        var allowed = true; var now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        foreach (var (k, max, window) in new[] { ("global", 30, 60000), (key, 5, 900000) })
        {
            using var cmd = conn.CreateCommand(); cmd.Transaction = tx;
            cmd.CommandText = "INSERT INTO auth_limits VALUES ($key,$now,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN $now-started >= $window THEN 1 ELSE attempts+1 END, started=CASE WHEN $now-started >= $window THEN $now ELSE started END RETURNING attempts;";
            cmd.Parameters.AddWithValue("$key", k); cmd.Parameters.AddWithValue("$now", now); cmd.Parameters.AddWithValue("$window", window);
            if (Convert.ToInt32(cmd.ExecuteScalar()) > max) allowed = false;
        }
        tx.Commit(); return allowed;
    }
    public void ClearAttempts(string key)
    {
        using var conn = _factory.CreateConnection(); using var cmd = conn.CreateCommand(); cmd.CommandText = "DELETE FROM auth_limits WHERE key=$key"; cmd.Parameters.AddWithValue("$key", key); cmd.ExecuteNonQuery();
    }
    public void Audit(string? userId, string outcome)
    {
        using var conn = _factory.CreateConnection(); using var cmd = conn.CreateCommand(); cmd.CommandText = "INSERT INTO auth_audit VALUES ($id,$now,$user,$event,'api')";
        cmd.Parameters.AddWithValue("$id", Guid.NewGuid().ToString()); cmd.Parameters.AddWithValue("$now", DateTime.UtcNow.ToString("o")); cmd.Parameters.AddWithValue("$user", (object?)userId ?? DBNull.Value); cmd.Parameters.AddWithValue("$event", outcome); cmd.ExecuteNonQuery();
    }
}
