using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

public record CreateCategoryRequest(string Name, string CodePrefix, string Color = "#6366f1", string Icon = "cake");

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly ICategoryService _service;
    public CategoriesController(ICategoryService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await _service.GetAllAsync(User.FindFirstValue("shop")!));

    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCategoryRequest request)
    {
        try
        {
            var created = await _service.CreateAsync(User.FindFirstValue("shop")!, request.Name, request.CodePrefix, request.Color, request.Icon);
            return Ok(created);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        await _service.DeleteAsync(id, User.FindFirstValue("shop")!);
        return NoContent();
    }
}