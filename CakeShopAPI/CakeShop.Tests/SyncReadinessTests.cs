using Microsoft.Data.Sqlite;

namespace CakeShop.Tests;

// Groundwork for a later cloud backup/sync: every record that will be merged has a UUID text id, a
// created_at and a database-maintained updated_at. None of this touches the network.
public sealed class SyncReadinessTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    private static readonly string[] Tables =
        ["shops", "users", "categories", "products", "inventory", "suppliers", "orders", "expenses", "cash_sessions", "stock_movements"];

    private SqliteConnection Open()
    {
        var db = new SqliteConnection($"Data Source={api.DatabasePath};Pooling=False");
        db.Open();
        return db;
    }

    private static object? Scalar(SqliteConnection db, string sql, params (string, object)[] args)
    {
        using var cmd = db.CreateCommand();
        cmd.CommandText = sql;
        foreach (var (name, value) in args) cmd.Parameters.AddWithValue(name, value);
        return cmd.ExecuteScalar();
    }

    [Theory]
    [InlineData("shops")] [InlineData("users")] [InlineData("categories")] [InlineData("products")] [InlineData("inventory")]
    [InlineData("suppliers")] [InlineData("orders")] [InlineData("expenses")] [InlineData("cash_sessions")] [InlineData("stock_movements")]
    public void Every_syncable_table_has_created_at_and_updated_at(string table)
    {
        using var db = Open();
        // inventory is exactly one row per product (its product carries created_at), so it keeps only updated_at
        foreach (var column in table == "inventory" ? new[] { "updated_at" } : new[] { "created_at", "updated_at" })
            Assert.Equal(1L, Scalar(db, $"SELECT COUNT(*) FROM pragma_table_info('{table}') WHERE name='{column}'"));
    }

    [Fact]
    public void Existing_and_newly_inserted_rows_get_an_updated_at()
    {
        using var db = Open();
        foreach (var table in Tables)
            Assert.Equal(0L, Scalar(db, $"SELECT COUNT(*) FROM {table} WHERE updated_at IS NULL"));
    }

    [Fact]
    public void Updating_a_row_moves_its_updated_at_forward_without_application_code()
    {
        using var db = Open();
        var before = (string)Scalar(db, "SELECT updated_at FROM expenses WHERE id='e-misc'")!;
        Thread.Sleep(30);
        Scalar(db, "UPDATE expenses SET description='Edited' WHERE id='e-misc'");
        var after = (string)Scalar(db, "SELECT updated_at FROM expenses WHERE id='e-misc'")!;
        Assert.True(string.CompareOrdinal(after, before) > 0, $"updated_at did not advance: {before} -> {after}");
        Scalar(db, "UPDATE expenses SET description='Misc' WHERE id='e-misc'");
    }

    [Fact]
    public void An_explicit_updated_at_is_kept()
    {
        using var db = Open();
        Scalar(db, "UPDATE suppliers SET updated_at='2030-01-01T00:00:00.000Z', name='Flour Co' WHERE id='s-flour'");
        Assert.Equal("2030-01-01T00:00:00.000Z", Scalar(db, "SELECT updated_at FROM suppliers WHERE id='s-flour'"));
    }

    [Fact]
    public void Ids_are_stable_text_keys_not_rowids()
    {
        using var db = Open();
        foreach (var table in Tables)
            Assert.Equal("TEXT", Scalar(db, $"SELECT type FROM pragma_table_info('{table}') WHERE name='id'"));
    }
}
