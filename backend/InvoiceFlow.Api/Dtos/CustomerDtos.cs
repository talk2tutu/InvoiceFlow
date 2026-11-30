using System.ComponentModel.DataAnnotations;

namespace InvoiceFlow.Api.Dtos;

public record CustomerDto(int Id, string Name, string? Email, string? Phone, string? Address, DateTime CreatedAt);

public record SaveCustomerRequest(
    [Required, MaxLength(200)] string Name,
    [EmailAddress] string? Email,
    [MaxLength(30)] string? Phone,
    [MaxLength(300)] string? Address);