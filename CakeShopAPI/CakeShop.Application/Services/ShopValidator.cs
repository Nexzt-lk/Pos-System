using CakeShop.Application.DTOs;
using System.Text.RegularExpressions;
namespace CakeShop.Application.Services;
public static class ShopValidator
{
    public static void Validate(UpdateShopRequest request)
    {
        static string Field(string? value,string label,int max,bool required=false)
        {
            var text=value?.Trim()??"";
            if(text.Length>max || required && text.Length==0) throw new DomainException("Invalid "+label+".");
            return text;
        }
        request.Name=Field(request.Name,"shop name",200,true);
        request.BranchCode=Field(request.BranchCode,"branch code",16,true);
        request.Address=Field(request.Address,"address",1000);
        request.Phone=Field(request.Phone,"phone",50);
        request.Email=Field(request.Email,"email",320);
        request.Currency=Field(request.Currency,"currency",3,true).ToUpperInvariant();
        request.ReceiptFooter=Field(request.ReceiptFooter,"receipt footer",1000);
        if(!Regex.IsMatch(request.BranchCode,"^[A-Za-z0-9]{1,16}$")) throw new DomainException("Branch code must contain 1 to 16 letters or digits.");
        if(!Regex.IsMatch(request.Currency,"^[A-Z]{3}$")) throw new DomainException("Currency must be a three-letter code.");
    }
}
