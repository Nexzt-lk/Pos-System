using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
using CakeShop.Domain.Enums;

namespace CakeShop.Application.Services;

public class InventoryService : IInventoryService
{
    private readonly IStockMovementRepository _movements;
    private readonly IInventoryWriter _writer;
    public InventoryService(IStockMovementRepository movements, IInventoryWriter writer)
    { _movements = movements; _writer = writer; }

    public async Task<StockMovementDto> RecordMovementAsync(RecordStockMovementRequest request)
    {
        if (!Enum.TryParse<StockMovementType>(request.Type, true, out var movementType) ||
            !Enum.IsDefined(movementType) || movementType == StockMovementType.Sale)
            throw new DomainException("Unknown stock movement type. Use checkout for sales.");
        if (request.Quantity < 0 || (movementType != StockMovementType.Adjust && request.Quantity == 0) ||
            request.Quantity > 1000000 || decimal.Round(request.Quantity,3) != request.Quantity)
            throw new DomainException("Invalid stock quantity (maximum 3 decimal places).");
        if (request.CostPerUnit.HasValue) SaleValidator.Money(request.CostPerUnit.Value, "Unit cost");
        var movement = new StockMovement
        {
            Id = Guid.NewGuid().ToString(),
            ProductId = request.ProductId,
            Type = movementType,
            Quantity = request.Quantity,
            Note = request.Note,
            CostPerUnit = request.CostPerUnit,
            DoneBy = request.DoneBy,
            CreatedAt = DateTime.UtcNow
        };

        await _writer.RecordAsync(movement);

        return new StockMovementDto
        {
            Id = movement.Id,
            ProductId = movement.ProductId,
            Type = movement.Type.ToString().ToUpperInvariant(),
            Quantity = movement.Quantity,
            QuantityBefore = movement.QuantityBefore,
            QuantityAfter = movement.QuantityAfter,
            ReferenceId = movement.ReferenceId,
            Note = movement.Note,
            CostPerUnit = movement.CostPerUnit,
            DoneBy = movement.DoneBy,
            CreatedAt = movement.CreatedAt
        };
    }

    public async Task<List<StockMovementDto>> GetMovementsByProductAsync(string productId)
    {
        var list = await _movements.GetByProductAsync(productId);
        return list.Select(m => new StockMovementDto
        {
            Id = m.Id,
            ProductId = m.ProductId,
            Type = m.Type.ToString().ToUpperInvariant(),
            Quantity = m.Quantity,
            QuantityBefore = m.QuantityBefore,
            QuantityAfter = m.QuantityAfter,
            ReferenceId = m.ReferenceId,
            Note = m.Note,
            CostPerUnit = m.CostPerUnit,
            DoneBy = m.DoneBy,
            CreatedAt = m.CreatedAt
        }).ToList();
    }
}
