using InvoiceFlow.Api.Data;
using InvoiceFlow.Api.Dtos;
using InvoiceFlow.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InvoiceFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController(AppDbContext db, TimeProvider timeProvider) : ControllerBase
{
    private static readonly TimeZoneInfo NzTime = TimeZoneInfo.FindSystemTimeZoneById("Pacific/Auckland");

    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Get()
    {
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(timeProvider.GetUtcNow(), NzTime).DateTime);
        var monthStart = new DateOnly(today.Year, today.Month, 1);

        // Only invoices that have been sent count towards money owed
        var invoices = await db.Invoices.AsNoTracking()
            .Where(i => i.Status != InvoiceStatus.Draft && i.Status != InvoiceStatus.Void)
            .Select(i => new
            {
                i.Status, i.Total,
                CustomerName = i.Customer.Name,
                Paid = i.Payments.Sum(p => p.Amount)
            })
            .ToListAsync();

        var payments = await db.Payments.AsNoTracking()
            .Select(p => new { p.Amount, p.PaidOn })
            .ToListAsync();

        var overdue = invoices.Where(i => i.Status == InvoiceStatus.Overdue).ToList();

        var revenueByMonth = Enumerable.Range(0, 6)
            .Select(n => monthStart.AddMonths(n - 5))
            .Select(m => new MonthlyRevenueDto(
                m.ToString("MMM yyyy"),
                payments.Where(p => p.PaidOn.Year == m.Year && p.PaidOn.Month == m.Month).Sum(p => p.Amount)))
            .ToList();

        var topCustomers = invoices
            .GroupBy(i => i.CustomerName)
            .Select(g => new TopCustomerDto(g.Key, g.Sum(i => i.Total)))
            .OrderByDescending(c => c.TotalInvoiced)
            .Take(5)
            .ToList();

        return new DashboardDto(
            Outstanding: invoices.Sum(i => i.Total - i.Paid),
            Overdue: overdue.Sum(i => i.Total - i.Paid),
            OverdueCount: overdue.Count,
            PaidThisMonth: payments.Where(p => p.PaidOn >= monthStart).Sum(p => p.Amount),
            RevenueByMonth: revenueByMonth,
            TopCustomers: topCustomers);
    }
}