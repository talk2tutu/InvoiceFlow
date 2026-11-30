using InvoiceFlow.Api.Data;
using InvoiceFlow.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace InvoiceFlow.Api.Services;

public class OverdueInvoiceService(
    IServiceScopeFactory scopeFactory,
    ILogger<OverdueInvoiceService> logger,
    TimeProvider timeProvider) : BackgroundService
{
    private static readonly TimeZoneInfo NzTime = TimeZoneInfo.FindSystemTimeZoneById("Pacific/Auckland");

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(24));
        do
        {
            try
            {
                var count = await CheckOverdueInvoicesAsync(stoppingToken);
                logger.LogInformation("Overdue check complete: {Count} invoice(s) marked overdue", count);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Overdue invoice check failed");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    public async Task<int> CheckOverdueInvoicesAsync(CancellationToken ct = default)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var now = timeProvider.GetUtcNow();
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(now, NzTime).DateTime);

        var candidates = await db.Invoices
            .Include(i => i.Customer)
            .Where(i => i.DueDate < today)
            .ToListAsync(ct);

        var overdue = candidates.Where(i => OverdueRules.IsOverdue(i.Status, i.DueDate, today)).ToList();

        foreach (var invoice in overdue)
        {
            invoice.Status = InvoiceStatus.Overdue;
            db.Reminders.Add(new Reminder
            {
                InvoiceId = invoice.Id,
                SentAt = now.UtcDateTime,
                Message = $"Invoice {invoice.InvoiceNumber} for ${invoice.Total:0.00} was due on {invoice.DueDate:dd MMM yyyy}."
            });

            // In production this would send an email; for now we log it
            logger.LogInformation("Reminder: {InvoiceNumber} overdue, notifying {Email}",
                invoice.InvoiceNumber, invoice.Customer.Email ?? "(no email)");
        }

        await db.SaveChangesAsync(ct);
        return overdue.Count;
    }
}