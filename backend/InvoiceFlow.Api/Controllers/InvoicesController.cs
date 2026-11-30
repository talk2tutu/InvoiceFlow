using InvoiceFlow.Api.Data;
using InvoiceFlow.Api.Dtos;
using InvoiceFlow.Api.Models;
using InvoiceFlow.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InvoiceFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InvoicesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<InvoiceSummaryDto>>> GetAll([FromQuery] InvoiceStatus? status)
    {
        var query = db.Invoices.AsNoTracking();
        if (status is not null) query = query.Where(i => i.Status == status);

        return await query
            .OrderByDescending(i => i.IssueDate).ThenByDescending(i => i.Id)
            .Select(i => new InvoiceSummaryDto(
                i.Id, i.InvoiceNumber, i.CustomerId, i.Customer.Name,
                i.IssueDate, i.DueDate, i.Status, i.Total,
                i.Payments.Sum(p => p.Amount),
                i.Total - i.Payments.Sum(p => p.Amount)))
            .ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<InvoiceDetailDto>> GetById(int id)
    {
        var invoice = await db.Invoices.AsNoTracking()
            .Include(i => i.Customer)
            .Include(i => i.LineItems)
            .Include(i => i.Payments)
            .FirstOrDefaultAsync(i => i.Id == id);

        return invoice is null ? NotFound() : ToDetail(invoice);
    }

    [HttpPost]
    public async Task<ActionResult<InvoiceDetailDto>> Create(CreateInvoiceRequest request)
    {
        if (request.DueDate < request.IssueDate)
            ModelState.AddModelError(nameof(request.DueDate), "Due date cannot be before the issue date.");

        if (!await db.Customers.AnyAsync(c => c.Id == request.CustomerId))
            ModelState.AddModelError(nameof(request.CustomerId), "Customer not found.");

        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var totals = InvoiceCalculator.Calculate(request.LineItems.Select(l => (l.Quantity, l.UnitPrice)));
        var nextNumber = await db.Invoices.CountAsync() + 1;

        var invoice = new Invoice
        {
            InvoiceNumber = InvoiceCalculator.FormatInvoiceNumber(nextNumber),
            CustomerId = request.CustomerId,
            IssueDate = request.IssueDate,
            DueDate = request.DueDate,
            Notes = request.Notes,
            Subtotal = totals.Subtotal,
            GstAmount = totals.Gst,
            Total = totals.Total,
            LineItems = request.LineItems.Select(l => new InvoiceLineItem
            {
                Description = l.Description.Trim(),
                Quantity = l.Quantity,
                UnitPrice = l.UnitPrice,
                LineTotal = InvoiceCalculator.LineTotal(l.Quantity, l.UnitPrice)
            }).ToList()
        };

        db.Invoices.Add(invoice);
        await db.SaveChangesAsync();
        await db.Entry(invoice).Reference(i => i.Customer).LoadAsync();

        return CreatedAtAction(nameof(GetById), new { id = invoice.Id }, ToDetail(invoice));
    }

    [HttpPost("{id:int}/send")]
    public async Task<IActionResult> Send(int id)
    {
        var invoice = await db.Invoices.FindAsync(id);
        if (invoice is null) return NotFound();
        if (invoice.Status != InvoiceStatus.Draft)
            return Conflict($"Only draft invoices can be sent. Current status: {invoice.Status}.");

        invoice.Status = InvoiceStatus.Sent;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id:int}/void")]
    public async Task<IActionResult> Void(int id)
    {
        var invoice = await db.Invoices.FindAsync(id);
        if (invoice is null) return NotFound();
        if (invoice.Status is InvoiceStatus.Paid or InvoiceStatus.PartiallyPaid)
            return Conflict("Invoices with payments cannot be voided.");
        if (invoice.Status == InvoiceStatus.Void)
            return Conflict("Invoice is already void.");

        invoice.Status = InvoiceStatus.Void;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static InvoiceDetailDto ToDetail(Invoice i)
    {
        var paid = i.Payments.Sum(p => p.Amount);
        return new InvoiceDetailDto(
            i.Id, i.InvoiceNumber, i.CustomerId, i.Customer.Name,
            i.IssueDate, i.DueDate, i.Status,
            i.Subtotal, i.GstAmount, i.Total, paid, i.Total - paid, i.Notes,
            i.LineItems.Select(l => new LineItemDto(l.Id, l.Description, l.Quantity, l.UnitPrice, l.LineTotal)).ToList());
    }
}