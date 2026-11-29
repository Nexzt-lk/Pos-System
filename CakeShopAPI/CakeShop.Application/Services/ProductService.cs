
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;

namespace CakeShop.Application.Services;

public class ProductService : IProductService
{
    private readonly IProductRepository _products;
    private readonly ICategoryRepository _categories;
    private readonly IInventoryRepository _inventory;
    private readonly IInventoryOperations _operations;

    public ProductService(
        IProductRepository products,
        ICategoryRepository categories,
        IInventoryRepository inventory,
        IInventoryOperations operations)
    {
        _products = products;
        _categories = categories;
        _inventory = inventory;
        _operations = operations;
    }

    public async Task<List<ProductDto>> GetAllAsync(bool includeInactive = false, string? shopId = null)
    {
        var products = await _products.GetAllAsync(includeInactive, shopId);
        var categories = await _categories.GetAllAsync();
        var result = new List<ProductDto>();

        foreach (var p in products)
        {
            var stock = await _inventory.GetByProductIdAsync(p.Id);
            var category = categories.FirstOrDefault(c => c.Id == p.CategoryId);

            result.Add(new ProductDto
            {
                Id = p.Id,
                ShopId = p.ShopId,
                CategoryId = p.CategoryId,
                CategoryName = category?.Name,
                ItemCode = p.ItemCode,
                ProductCode = p.ProductCode,
                Name = p.Name,
                Description = p.Description,
                Price = p.Price,
                CostPrice = p.CostPrice,
                DiscountPercent = p.DiscountPercent,
                Barcode = p.Barcode,
                ImagePath = p.ImagePath,
                Unit = p.Unit,
                TrackInventory = p.TrackInventory,
                IsActive = p.IsActive,
                CurrentStock = stock?.Quantity ?? 0,
                IsLowStock = stock?.IsLowStock ?? false
            });
        }
        return result;
    }

    public async Task<ProductDto?> GetByBarcodeAsync(string barcode, string? shopId = null)
    {
        var p = await _products.GetByBarcodeAsync(barcode, shopId);
        if (p == null) return null;

        var stock = await _inventory.GetByProductIdAsync(p.Id);
        var category = p.CategoryId != null ? await _categories.GetByIdAsync(p.CategoryId) : null;

        return new ProductDto
        {
            Id = p.Id,
            ShopId = p.ShopId,
            CategoryId = p.CategoryId,
            CategoryName = category?.Name,
            ItemCode = p.ItemCode,
            ProductCode = p.ProductCode,
            Name = p.Name,
            Description = p.Description,
            Price = p.Price,
            CostPrice = p.CostPrice,
                DiscountPercent = p.DiscountPercent,
            Barcode = p.Barcode,
            ImagePath = p.ImagePath,
            Unit = p.Unit,
            TrackInventory = p.TrackInventory,
            IsActive = p.IsActive,
            CurrentStock = stock?.Quantity ?? 0,
            IsLowStock = stock?.IsLowStock ?? false
        };
    }

    public async Task<ProductDto> CreateAsync(CreateProductRequest request)
    {
        ValidateProduct(request.Name, request.Price, request.CostPrice, request.DiscountPercent);
        var result=await _operations.SaveAsync(new InventoryOperationRequest {
            OperationId=request.OperationId,ShopId=request.ShopId??"",DoneBy=request.DoneBy,Type="IN",Quantity=request.InitialStock,
            RecordExpense=false,Note="Opening stock on product creation",
            NewProduct=new InventoryProductDraft {
                CategoryId=request.CategoryId,Name=request.Name,Description=request.Description,Price=request.Price,CostPrice=request.CostPrice,
                Barcode=request.Barcode,ImagePath=request.ImagePath,Unit=request.Unit,TrackInventory=request.TrackInventory,MinStockAlert=request.MinStockAlert
            }
        });
        var product=await _products.GetByIdAsync(result.ProductId) ?? throw new NotFoundException("Saved product is unavailable.");
        // The stock operation creates the product without a discount; store the owner's discount on it.
        if (product.DiscountPercent != request.DiscountPercent)
        {
            product.DiscountPercent = request.DiscountPercent;
            await _products.UpdateAsync(product);
        }
        var stock=await _inventory.GetByProductIdAsync(product.Id);
        var category=product.CategoryId==null?null:await _categories.GetByIdAsync(product.CategoryId);
        return new ProductDto {
            Id=product.Id,ShopId=product.ShopId,CategoryId=product.CategoryId,CategoryName=category?.Name,ItemCode=product.ItemCode,ProductCode=product.ProductCode,
            Name=product.Name,Description=product.Description,Price=product.Price,CostPrice=product.CostPrice,DiscountPercent=product.DiscountPercent,Barcode=product.Barcode,
            ImagePath=product.ImagePath,Unit=product.Unit,TrackInventory=product.TrackInventory,IsActive=product.IsActive,
            CurrentStock=stock?.Quantity??0,IsLowStock=product.TrackInventory && (stock?.IsLowStock??false)
        };
    }

    public async Task UpdateAsync(string id, UpdateProductRequest request)
    {
        ValidateProduct(request.Name, request.Price, request.CostPrice, request.DiscountPercent);
        var product = await _products.GetByIdAsync(id)
            ?? throw new NotFoundException("Product not found.");

        if (!string.IsNullOrWhiteSpace(request.ShopId))
        {
            product.ShopId = request.ShopId;
        }
        product.CategoryId = request.CategoryId;
        product.Name = NameFormatter.Format(request.Name);
        product.Description = request.Description;
        product.Price = request.Price;
        product.CostPrice = request.CostPrice;
        product.DiscountPercent = request.DiscountPercent;
        product.Barcode = string.IsNullOrWhiteSpace(request.Barcode) ? null : request.Barcode;
        if (request.ImagePath != null)
        {
            product.ImagePath = string.IsNullOrWhiteSpace(request.ImagePath) ? null : request.ImagePath;
        }
        product.Unit = request.Unit;
        product.TrackInventory = request.TrackInventory;
        product.IsActive = request.IsActive;
        product.UpdatedAt = DateTime.UtcNow;
        product.SyncStatus = "pending";

        await _products.UpdateAsync(product);
    }

    // Soft delete — keeps historical order_items referencing this product intact.
    public async Task DeleteAsync(string id) => await _products.DeleteAsync(id);
    private static void ValidateProduct(string name, decimal price, decimal? cost, decimal discountPercent)
    {
        if (string.IsNullOrWhiteSpace(name) || name.Length > 200) throw new DomainException("Product name is required (maximum 200 characters).");
        SaleValidator.Money(price, "Price");
        if (cost.HasValue) SaleValidator.Money(cost.Value, "Cost price");
        if (discountPercent < 0 || discountPercent > 100 || decimal.Round(discountPercent, 2) != discountPercent)
            throw new DomainException("Discount must be between 0 and 100 percent, with at most 2 decimal places.");
    }
}
