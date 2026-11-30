using InvoiceFlow.Api.Models;
using InvoiceFlow.Api.Services;
using Xunit;

namespace InvoiceFlow.Tests;

public class PaymentRulesTests
{
    [Theory]
    [InlineData(InvoiceStatus.Draft)]
    [InlineData(InvoiceStatus.Void)]
    [InlineData(InvoiceStatus.Paid)]
    public void Validate_RejectsPaymentsForBlockedStatuses(InvoiceStatus status)
    {
        Assert.NotNull(PaymentRules.Validate(status, balance: 100m, amount: 10m));
    }

    [Fact]
    public void Validate_RejectsOverpayment()
    {
        var error = PaymentRules.Validate(InvoiceStatus.Sent, balance: 100m, amount: 100.01m);
        Assert.NotNull(error);
        Assert.Contains("exceeds the balance", error);
    }

    [Theory]
    [InlineData(InvoiceStatus.Sent)]
    [InlineData(InvoiceStatus.PartiallyPaid)]
    [InlineData(InvoiceStatus.Overdue)]
    public void Validate_AllowsValidPayment(InvoiceStatus status)
    {
        Assert.Null(PaymentRules.Validate(status, balance: 100m, amount: 100m));
    }

    [Fact]
    public void StatusAfterPayment_IsPaid_WhenFullyPaid()
    {
        Assert.Equal(InvoiceStatus.Paid, PaymentRules.StatusAfterPayment(356.50m, 356.50m));
    }

    [Fact]
    public void StatusAfterPayment_IsPartiallyPaid_WhenBalanceRemains()
    {
        Assert.Equal(InvoiceStatus.PartiallyPaid, PaymentRules.StatusAfterPayment(356.50m, 100m));
    }
}
