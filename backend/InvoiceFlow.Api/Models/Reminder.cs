namespace InvoiceFlow.Api.Models;

public class Reminder
{
    public int Id { get; set; }
    public int InvoiceId { get; set; }
    public Invoice Invoice { get; set; } = null!;
    public DateTime SentAt { get; set; }
    public required string Message { get; set; }
}