using InvoiceFlow.Api.Data;
using InvoiceFlow.Api.Dtos;
using InvoiceFlow.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InvoiceFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CustomersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<CustomerDto>>> GetAll([FromQuery] string? search)
    {
        var query = db.Customers.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(c => EF.Functions.ILike(c.Name, $"%{search}%")
                                  || (c.Email != null && EF.Functions.ILike(c.Email, $"%{search}%")));

        return await query
            .OrderBy(c => c.Name)
            .Select(c => new CustomerDto(c.Id, c.Name, c.Email, c.Phone, c.Address, c.CreatedAt))
            .ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CustomerDto>> GetById(int id)
    {
        var c = await db.Customers.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (c is null) return NotFound();
        return new CustomerDto(c.Id, c.Name, c.Email, c.Phone, c.Address, c.CreatedAt);
    }

    [HttpPost]
    public async Task<ActionResult<CustomerDto>> Create(SaveCustomerRequest request)
    {
        var customer = new Customer
        {
            Name = request.Name.Trim(),
            Email = request.Email,
            Phone = request.Phone,
            Address = request.Address
        };

        db.Customers.Add(customer);
        await db.SaveChangesAsync();

        var dto = new CustomerDto(customer.Id, customer.Name, customer.Email, customer.Phone, customer.Address, customer.CreatedAt);
        return CreatedAtAction(nameof(GetById), new { id = customer.Id }, dto);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, SaveCustomerRequest request)
    {
        var customer = await db.Customers.FindAsync(id);
        if (customer is null) return NotFound();

        customer.Name = request.Name.Trim();
        customer.Email = request.Email;
        customer.Phone = request.Phone;
        customer.Address = request.Address;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var customer = await db.Customers.FindAsync(id);
        if (customer is null) return NotFound();

        if (await db.Invoices.AnyAsync(i => i.CustomerId == id))
            return Conflict("This customer has invoices and cannot be deleted.");

        db.Customers.Remove(customer);
        await db.SaveChangesAsync();
        return NoContent();
    }
}