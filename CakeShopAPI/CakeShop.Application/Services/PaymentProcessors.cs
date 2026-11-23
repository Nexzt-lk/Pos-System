using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Services;

public interface IPaymentProcessor
{
    string Method { get; }
    Payment Prepare(Order order, CreateSaleRequest request);
}
public sealed class CashPaymentProcessor : IPaymentProcessor
{
    public string Method => "CASH";
    public Payment Prepare(Order order, CreateSaleRequest request)
    {
        if (!request.CashGiven.HasValue || request.CashGiven.Value < order.TotalAmount)
            throw new DomainException("Cash given is required and must cover the total.");
        return new Payment { OrderId = order.Id, Method = Method, Amount = order.TotalAmount,
            CashGiven = request.CashGiven, ChangeGiven = request.CashGiven - order.TotalAmount };
    }
}
public sealed class CardPaymentProcessor : IPaymentProcessor
{
    public string Method => "CARD";
    public Payment Prepare(Order order, CreateSaleRequest request) =>
        new() { OrderId = order.Id, Method = Method, Amount = order.TotalAmount, ReferenceNo = request.CardReferenceNo };
}

public sealed class TransferPaymentProcessor : IPaymentProcessor
{
    public string Method => "TRANSFER";
    public Payment Prepare(Order order, CreateSaleRequest request) =>
        new() { OrderId = order.Id, Method = Method, Amount = order.TotalAmount, ReferenceNo = request.CardReferenceNo };
}
