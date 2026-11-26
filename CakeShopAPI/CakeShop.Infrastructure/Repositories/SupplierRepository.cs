using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

public class SupplierRepository(ISqliteConnectionFactory factory) : ISupplierRepository
{
    public async Task<List<Supplier>> GetAllAsync(string shopId)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT * FROM suppliers WHERE shop_id=$shop AND is_active=1 ORDER BY name;";
        cmd.Parameters.AddWithValue("$shop", shopId);
        using var reader = await cmd.ExecuteReaderAsync();
        var result = new List<Supplier>();
        while (await reader.ReadAsync()) result.Add(Map(reader));
        return result;
    }

    public async Task<Supplier?> GetByIdAsync(string id, string shopId)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT * FROM suppliers WHERE id=$id AND shop_id=$shop AND is_active=1;";
        cmd.Parameters.AddWithValue("$id", id);
        cmd.Parameters.AddWithValue("$shop", shopId);
        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Map(reader) : null;
    }

    public async Task AddAsync(Supplier s)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = @"INSERT INTO suppliers
            (id,shop_id,name,phone,contact_person,email,address,notes,is_active,created_at,sync_status)
            VALUES ($id,$shop,$name,$phone,$contact,$email,$address,$notes,1,$created,'pending');";
        Bind(cmd, s);
        cmd.Parameters.AddWithValue("$created", s.CreatedAt);
        await cmd.ExecuteNonQueryAsync();
    }

    public async Task UpdateAsync(Supplier s)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = @"UPDATE suppliers SET name=$name,phone=$phone,contact_person=$contact,email=$email,
            address=$address,notes=$notes,sync_status='pending' WHERE id=$id AND shop_id=$shop;";
        Bind(cmd, s);
        await cmd.ExecuteNonQueryAsync();
    }

    public async Task DeactivateAsync(string id, string shopId)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "UPDATE suppliers SET is_active=0,sync_status='pending' WHERE id=$id AND shop_id=$shop;";
        cmd.Parameters.AddWithValue("$id", id);
        cmd.Parameters.AddWithValue("$shop", shopId);
        await cmd.ExecuteNonQueryAsync();
    }

    private static void Bind(SqliteCommand cmd, Supplier s)
    {
        cmd.Parameters.AddWithValue("$id", s.Id);
        cmd.Parameters.AddWithValue("$shop", s.ShopId);
        cmd.Parameters.AddWithValue("$name", s.Name);
        cmd.Parameters.AddWithValue("$phone", s.Phone);
        cmd.Parameters.AddWithValue("$contact", s.ContactPerson);
        cmd.Parameters.AddWithValue("$email", s.Email);
        cmd.Parameters.AddWithValue("$address", s.Address);
        cmd.Parameters.AddWithValue("$notes", s.Notes);
    }

    private static string Str(SqliteDataReader r, string column)
    {
        var i = r.GetOrdinal(column);
        return r.IsDBNull(i) ? string.Empty : r.GetString(i);
    }

    private static Supplier Map(SqliteDataReader r) => new()
    {
        Id = Str(r, "id"),
        ShopId = Str(r, "shop_id"),
        Name = Str(r, "name"),
        Phone = Str(r, "phone"),
        ContactPerson = Str(r, "contact_person"),
        Email = Str(r, "email"),
        Address = Str(r, "address"),
        Notes = Str(r, "notes"),
        IsActive = r.GetInt32(r.GetOrdinal("is_active")) == 1,
        CreatedAt = Str(r, "created_at"),
        SyncStatus = Str(r, "sync_status")
    };
}
