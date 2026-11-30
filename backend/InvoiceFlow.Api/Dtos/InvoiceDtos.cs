using System.ComponentModel.DataAnnotations;
using InvoiceFlow.Api.Models;

namespace InvoiceFlow.Api.Dtos;

public record LineItemRequest(
    [Required, MaxLength(300)] string Description,
    [Range(typeof(decimal), "0.01", "100000")] decimal Quantity,
    [Range(typeof(decimal), "0", "10000000")] decimal UnitPrice);

public record CreateInvoiceRequest(
    [Range(1, int.MaxValue)] int CustomerId,
    DateOnly IssueDate,
    DateOnly DueDate,
    [Required, MinLength(1)] List<LineItemRequest> LineItems,
    [MaxLength(1000)] string? Notes);

public record LineItemDto(int Id, string Description, decimal Quantity, decimal UnitPrice, decimal LineTotal);

public record InvoiceSummaryDto(
    int Id, string InvoiceNumber, int CustomerId, string CustomerName,
    DateOnly IssueDate, DateOnly DueDate, InvoiceStatus Status,
    decimal Total, decimal AmountPaid, decimal Balance);

public record InvoiceDetailDto(
    int Id, string InvoiceNumber, int CustomerId, string CustomerName,
    DateOnly IssueDate, DateOnly DueDate, InvoiceStatus Status,
    decimal Subtotal, decimal GstAmount, decimal Total,
    decimal AmountPaid, decimal Balance, string? Notes,
    List<LineItemDto> LineItems);