using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;

namespace CakeShop.Application.Services;

public interface ISetupService
{
    Task<bool> NeedsSetupAsync();
    Task CompleteAsync(SetupRequest request);
}

public class SetupRequest
{
    public string ShopName { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string ConfirmPassword { get; set; } = string.Empty;
}

// First run on a new computer: the database has no owner who can sign in, so the person installing the POS
// enters the shop's details and creates the owner account. Once a usable owner exists, setup is closed for
// good and every change goes through the signed-in owner.
public sealed class SetupService(IUserRepository users, IShopRepository shops, IAuthService auth, IShopService shopService) : ISetupService
{
    // Accounts that older versions created on a new database, without passwords. Nobody can sign in with
    // them, so setup retires them once the real owner exists.
    private static readonly string[] BuiltInAccounts =
    [
        "u0000000-0000-0000-0000-000000000001", "u0000000-0000-0000-0000-000000000002",
        "u0000000-0000-0000-0000-000000000003", "u0000000-0000-0000-0000-000000000004"
    ];

    // Two setup requests at once must not both create an owner.
    private static readonly SemaphoreSlim Gate = new(1, 1);

    public async Task<bool> NeedsSetupAsync() =>
        !(await users.GetAllAsync()).Any(u => u.Role == "owner" && !u.CredentialResetRequired && CredentialHash.IsHash(u.PasswordHash));

    public async Task CompleteAsync(SetupRequest request)
    {
        await Gate.WaitAsync();
        try
        {
            if (!await NeedsSetupAsync()) throw new ConflictException("Setup is already complete. Sign in instead.");
            if (request.Password != request.ConfirmPassword) throw new DomainException("The two passwords do not match.");
            var shop = await shops.GetCurrentShopAsync() ?? throw new NotFoundException("Shop is not configured.");

            // Check the shop details before creating anything, so a mistake there changes nothing.
            var details = new UpdateShopRequest
            {
                Name = request.ShopName, Address = request.Address, Phone = request.Phone,
                BranchCode = shop.BranchCode, Email = shop.Email, Currency = shop.Currency, ReceiptFooter = shop.ReceiptFooter
            };
            ShopValidator.Validate(details);

            await auth.CreateUserAsync(new CreateUserRequest
            {
                Username = request.Username, Password = request.Password, Role = "owner", ShopId = shop.Id
            });
            await shopService.UpdateCurrentShopAsync(details, shop.Id);

            foreach (var id in BuiltInAccounts)
                if ((await users.GetByIdAsync(id))?.IsActive == true) await users.DeleteAsync(id);
        }
        finally { Gate.Release(); }
    }
}
