using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

/// <summary>Owns the transaction for product, price, stock, expense and retry receipt.</summary>
public sealed class InventoryOperations(ISqliteConnectionFactory factory, BusinessTime time) : IInventoryOperations
{
    static string Money(decimal value) => value.ToString("0.00", CultureInfo.InvariantCulture);

    public async Task<InventoryOperationResult> SaveAsync(InventoryOperationRequest r)
    {
        InventoryOperationValidator.Validate(r);
        var fingerprint = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new {Request=r, Actor=r.DoneBy}))));
        using var db = factory.CreateConnection();
        using var tx = db.BeginTransaction(deferred:false);
        SqliteCommand Command(string sql, params (string Name,object? Value)[] values)
        {
            var cmd=db.CreateCommand();cmd.Transaction=tx;cmd.CommandText=sql;
            foreach(var (name,value) in values) cmd.Parameters.AddWithValue(name,value??DBNull.Value);
            return cmd;
        }
        async Task<object?> Scalar(string sql, params (string Name,object? Value)[] values)
        { using var cmd=Command(sql,values);return await cmd.ExecuteScalarAsync(); }
        async Task Execute(string sql, params (string Name,object? Value)[] values)
        { using var cmd=Command(sql,values);await cmd.ExecuteNonQueryAsync(); }
        using (var retry=Command("SELECT request_hash,result_json FROM inventory_operations WHERE shop_id=$shop AND operation_id=$key",("$shop",r.ShopId),("$key",r.OperationId)))
        using (var reader=await retry.ExecuteReaderAsync())
        {
            if(await reader.ReadAsync())
            {
                if(reader.GetString(0)!=fingerprint) throw new ConflictException("This operation was already saved with different details. Open a new stock entry.");
                return JsonSerializer.Deserialize<InventoryOperationResult>(reader.GetString(1))!;
            }
        }
        var supplierName=r.SupplierName;
        if(!string.IsNullOrEmpty(r.SupplierId))
            supplierName=await Scalar("SELECT name FROM suppliers WHERE id=$id AND shop_id=$shop AND is_active=1",("$id",r.SupplierId),("$shop",r.ShopId)) as string
                ?? throw new NotFoundException("Supplier not found in this shop.");
        var productId=r.NewProduct != null ? Guid.NewGuid().ToString() : r.ProductId!;
        var now=DateTime.UtcNow;
        if(r.NewProduct is { } draft)
        {
            if(!string.IsNullOrEmpty(draft.CategoryId) && await Scalar("SELECT id FROM categories WHERE id=$id AND (shop_id=$shop OR shop_id IS NULL) AND is_active=1",("$id",draft.CategoryId),("$shop",r.ShopId)) == null)
                throw new NotFoundException("Category unavailable in this shop.");
            var barcode=string.IsNullOrWhiteSpace(draft.Barcode)?null:draft.Barcode.Trim();
            if(barcode != null && await Scalar("SELECT id FROM products WHERE shop_id=$shop AND barcode=$barcode",("$shop",r.ShopId),("$barcode",barcode)) != null)
                throw new ConflictException("Barcode is already used in this shop.");
            var categoryPrefix = string.IsNullOrEmpty(draft.CategoryId) ? null
                : await Scalar("SELECT code_prefix FROM categories WHERE id=$id AND (shop_id=$shop OR shop_id IS NULL)",
                    ("$id", draft.CategoryId), ("$shop", r.ShopId)) as string;
            var prefix = new string((categoryPrefix ?? "GEN").ToUpperInvariant()
                .Where(char.IsLetterOrDigit).Take(8).ToArray());
            if (prefix.Length == 0) prefix = "GEN";
            var stem = prefix + "-";
            var next = 1;
            using (var codeCommand = Command(
                "SELECT item_code FROM products WHERE shop_id=$shop AND substr(item_code,1,$length)=$stem",
                ("$shop", r.ShopId), ("$length", stem.Length), ("$stem", stem)))
            using (var codes = await codeCommand.ExecuteReaderAsync())
                while (await codes.ReadAsync())
                {
                    var suffix = codes.GetString(0)[stem.Length..];
                    if (int.TryParse(suffix, NumberStyles.None, CultureInfo.InvariantCulture, out var sequence))
                        next = Math.Max(next, sequence + 1);
                }
            var itemCode = stem + next.ToString("D4", CultureInfo.InvariantCulture);
            await Execute(@"INSERT INTO products(id,shop_id,category_id,item_code,product_code,name,description,price,cost_price,barcode,unit,image_path,track_inventory,is_active)
                VALUES ($id,$shop,$category,$code,$productCode,$name,$description,$price,$cost,$barcode,$unit,$image,$track,1)",
                ("$id",productId),("$shop",r.ShopId),("$category",string.IsNullOrEmpty(draft.CategoryId)?null:draft.CategoryId),("$code",itemCode),("$productCode",ReferenceCodes.Next(db,tx,"products")),
                ("$name",NameFormatter.Format(draft.Name)),("$description",draft.Description),("$price",Money(draft.Price)),("$cost",Money(draft.CostPrice??0)),
                ("$barcode",barcode),("$unit",draft.Unit),("$image",draft.ImagePath),("$track",draft.TrackInventory?1:0));
        }
        else
        {
            if(await Scalar("SELECT id FROM products WHERE id=$id AND shop_id=$shop AND is_active=1",("$id",productId),("$shop",r.ShopId)) == null)
                throw new NotFoundException("Product not found in this shop.");
            if(r.Price.HasValue || r.CostPrice.HasValue)
                await Execute("UPDATE products SET price=COALESCE($price,price),cost_price=COALESCE($cost,cost_price),updated_at=$now,sync_status='pending' WHERE id=$id AND shop_id=$shop",
                    ("$price",r.Price.HasValue?Money(r.Price.Value):null),("$cost",r.CostPrice.HasValue?Money(r.CostPrice.Value):null),("$now",now.ToString("o")),("$id",productId),("$shop",r.ShopId));
        }
        var before=Convert.ToDecimal(await Scalar("SELECT quantity FROM inventory WHERE product_id=$id",("$id",productId))??0,CultureInfo.InvariantCulture);
        var after=r.Type switch { "IN" or "RETURN" => before+r.Quantity, "ADJUST" => r.Quantity, _ => before-r.Quantity };
        if(after<0) throw new ConflictException("Insufficient stock.");
        var costValue=await Scalar("SELECT cost_price FROM products WHERE id=$id",("$id",productId));
        var cost=r.CostPerUnit??(costValue==null||costValue==DBNull.Value?0:Convert.ToDecimal(costValue,CultureInfo.InvariantCulture));
        var total=r.TotalCost??decimal.Round(r.Quantity*cost,2,MidpointRounding.AwayFromZero);
        SaleValidator.Money(total,"Total stock cost");
        await Execute(@"INSERT INTO inventory(id,product_id,shop_id,quantity,min_quantity,updated_at) VALUES ($id,$product,$shop,$qty,$min,$now)
            ON CONFLICT(product_id) DO UPDATE SET quantity=$qty,shop_id=$shop,updated_at=$now",
            ("$id",Guid.NewGuid().ToString()),("$product",productId),("$shop",r.ShopId),("$qty",after),("$min",r.NewProduct?.MinStockAlert??5),("$now",now.ToString("o")));
        string? movementId=null;
        if(r.NewProduct==null || r.Quantity>0)
        {
            movementId=Guid.NewGuid().ToString();
            await Execute(@"INSERT INTO stock_movements(id,shop_id,product_id,type,quantity,quantity_before,quantity_after,note,cost_per_unit,total_cost,supplier_id,supplier_name,invoice_no,payment_method,done_by,created_at)
                VALUES ($id,$shop,$product,$type,$qty,$before,$after,$note,$cost,$total,$supplier,$supplierName,$invoice,$payment,$by,$now)",
                ("$id",movementId),("$shop",r.ShopId),("$product",productId),("$type",r.Type),("$qty",r.Quantity),("$before",before),("$after",after),
                ("$note",r.Note),("$cost",Money(cost)),("$total",Money(total)),("$supplier",r.SupplierId),("$supplierName",supplierName),("$invoice",r.InvoiceNo),("$payment",r.PaymentMethod),("$by",r.DoneBy),("$now",now.ToString("o")));
            if(r.Type=="IN" && r.RecordExpense && total>0)
            {
                var expenseId=Guid.NewGuid().ToString();
                var productName=await Scalar("SELECT name FROM products WHERE id=$id",("$id",productId));
                await Execute(@"INSERT INTO expenses(id,shop_id,category,description,amount,expense_date,linked_product_id,linked_stock_movement_id,supplier_id,supplier_name,invoice_no,payment_method,added_by,local_id)
                    VALUES ($id,$shop,'Stock Purchase',$description,$amount,$date,$product,$movement,$supplier,$supplierName,$invoice,$payment,$by,$id)",
                    ("$id",expenseId),("$shop",r.ShopId),("$description","Stock Purchase: "+productName),("$amount",Money(total)),("$date",time.Local(now).ToString("yyyy-MM-dd")),
                    ("$product",productId),("$movement",movementId),("$supplier",r.SupplierId),("$supplierName",supplierName),("$invoice",r.InvoiceNo),("$payment",r.PaymentMethod),("$by",r.DoneBy));
            }
        }
        var result=new InventoryOperationResult(productId,movementId,before,after);
        await Execute("INSERT INTO inventory_operations(shop_id,operation_id,request_hash,result_json) VALUES ($shop,$key,$hash,$result)",
            ("$shop",r.ShopId),("$key",r.OperationId),("$hash",fingerprint),("$result",JsonSerializer.Serialize(result)));
        tx.Commit();
        return result;
    }
}
