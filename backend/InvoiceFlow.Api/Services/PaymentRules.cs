using InvoiceFlow.Api.Models;

namespace InvoiceFlow.Api.Services;

public static class PaymentRules
{
    // Returns an error message, or null if the payment is allowed
    public static string? Validate(InvoiceStatus status, decimal balance, decimal amount) => status switch
    {
        InvoiceStatus.Draft => "Send the invoice before recording payments.",
        InvoiceStatus.Void => "Cannot record a payment on a void invoice.",
        InvoiceStatus.Paid => "This invoice is already fully paid.",
        _ when amount <= 0 => "Payment amount must be greater than zero.",
        _ when amount > balance => $"Payment of {amount:0.00} exceeds the balance of {balance:0.00}.",
        _ => null
    };

    public static InvoiceStatus StatusAfterPayment(decimal total, decimal totalPaid) =>
        totalPaid >= total ? InvoiceStatus.Paid : InvoiceStatus.PartiallyPaid;
}