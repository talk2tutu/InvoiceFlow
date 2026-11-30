namespace InvoiceFlow.Api.Dtos;

public record ReminderDto(int Id, int InvoiceId, string InvoiceNumber, string CustomerName, DateTime SentAt, string Message);

public record OverdueCheckResult(int InvoicesMarkedOverdue);