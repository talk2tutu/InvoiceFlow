using InvoiceFlow.Api.Models;

namespace InvoiceFlow.Api.Services;

public static class OverdueRules
{
    public static bool IsOverdue(InvoiceStatus status, DateOnly dueDate, DateOnly today) =>
        status is InvoiceStatus.Sent or InvoiceStatus.PartiallyPaid && dueDate < today;
}