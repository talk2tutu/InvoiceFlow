using InvoiceFlow.Api.Data;
using InvoiceFlow.Api.Dtos;
using InvoiceFlow.Api.Models;
using InvoiceFlow.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InvoiceFlow.Api.Controllers;

[ApiController]
[Route("api/invoices/{invoiceId:int}/payments")]
public class PaymentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<PaymentDto>>> GetAll(int invoiceId)
    {
        if (!await db.Invoices.AnyAsync(i => i.Id == invoiceId)) return NotFound();

        return await db.Payments.AsNoTracking()
            .Where(p => p.InvoiceId == invoiceId)
            .OrderBy(p => p.PaidOn).ThenBy(p => p.Id)
            .Select(p => new PaymentDto(p.Id, p.Amount, p.PaidOn, p.Method, p.Reference))
            .ToListAsync();
    }

    [HttpPost]
    public async Task<ActionResult<PaymentDto>> Record(int invoiceId, RecordPaymentRequest request)
    {
        var invoice = await db.Invoices
            .Include(i => i.Payments)
            .FirstOrDefaultAsync(i => i.Id == invoiceId);
        if (invoice is null) return NotFound();

        var paidSoFar = invoice.Payments.Sum(p => p.Amount);
        var balance = invoice.Total - paidSoFar;

        var error = PaymentRules.Validate(invoice.Status, balance, request.Amount);
        if (error is not null) return Problem(detail: error, statusCode: StatusCodes.Status409Conflict);

        var payment = new Payment
        {
            Amount = request.Amount,
            PaidOn = request.PaidOn,
            Method = request.Method,
            Reference = request.Reference
        };

        invoice.Payments.Add(payment);
        invoice.Status = PaymentRules.StatusAfterPayment(invoice.Total, paidSoFar + request.Amount);
        await db.SaveChangesAsync();

        var dto = new PaymentDto(payment.Id, payment.Amount, payment.PaidOn, payment.Method, payment.Reference);
        return Created($"/api/invoices/{invoiceId}/payments/{payment.Id}", dto);
    }
}