using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

// Read: manager and owner. Write: owner only (enforced by ShopScopeFilter).
[ApiController]
[Authorize(Policy = ApiSecurity.ManagerOrOwner)]
[Route("api/[controller]")]
public class SuppliersController(ISupplierService service) : ControllerBase
{
    private string Shop => User.FindFirstValue("shop")!;

    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await service.GetAllAsync(Shop));

    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SupplierRequest request) => Ok(await service.CreateAsync(request));

    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] SupplierRequest request) => Ok(await service.UpdateAsync(id, request));

    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        await service.DeleteAsync(id, Shop);
        return NoContent();
    }
}
