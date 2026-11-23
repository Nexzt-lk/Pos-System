using Microsoft.Data.Sqlite;
namespace CakeShop.Infrastructure.Data;
public interface ISqliteConnectionFactory
{
    SqliteConnection CreateConnection();
}
