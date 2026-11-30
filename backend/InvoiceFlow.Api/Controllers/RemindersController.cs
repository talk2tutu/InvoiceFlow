using InvoiceFlow.Api.Data;
using InvoiceFlow.Api.Dtos;
using InvoiceFlow.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InvoiceFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RemindersController(AppDbContext db, OverdueInvoiceService overdueService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ReminderDto>>> GetAll()
    {
        return await db.Reminders.AsNoTracking()
            .OrderByDescending(r => r.SentAt)
            .Select(r => new ReminderDto(r.Id, r.InvoiceId, r.Invoice.InvoiceNumber,
                r.Invoice.Customer.Name, r.SentAt, r.Message))
            .ToListAsync();
    }

    // Runs the overdue check now instead of waiting for the daily schedule
    [HttpPost("run")]
    public async Task<ActionResult<OverdueCheckResult>> RunNow(CancellationToken ct)
    {
        var count = await overdueService.CheckOverdueInvoicesAsync(ct);
        return new OverdueCheckResult(count);
    }
}