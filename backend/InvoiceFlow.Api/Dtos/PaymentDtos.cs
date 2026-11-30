using System.ComponentModel.DataAnnotations;

namespace InvoiceFlow.Api.Dtos;

public record RecordPaymentRequest(
    [Range(typeof(decimal), "0.01", "10000000")] decimal Amount,
    DateOnly PaidOn,
    [MaxLength(50)] string? Method,
    [MaxLength(100)] string? Reference);

public record PaymentDto(int Id, decimal Amount, DateOnly PaidOn, string? Method, string? Reference);