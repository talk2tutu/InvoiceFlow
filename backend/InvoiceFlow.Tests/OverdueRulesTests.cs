using InvoiceFlow.Api.Models;
using InvoiceFlow.Api.Services;
using Xunit;

namespace InvoiceFlow.Tests;

public class OverdueRulesTests
{
    private static readonly DateOnly Today = new(2026, 12, 1);

    [Theory]
    [InlineData(InvoiceStatus.Sent)]
    [InlineData(InvoiceStatus.PartiallyPaid)]
    public void IsOverdue_True_WhenUnpaidAndPastDueDate(InvoiceStatus status)
    {
        Assert.True(OverdueRules.IsOverdue(status, Today.AddDays(-1), Today));
    }

    [Fact]
    public void IsOverdue_False_OnTheDueDateItself()
    {
        Assert.False(OverdueRules.IsOverdue(InvoiceStatus.Sent, Today, Today));
    }

    [Theory]
    [InlineData(InvoiceStatus.Draft)]
    [InlineData(InvoiceStatus.Paid)]
    [InlineData(InvoiceStatus.Void)]
    [InlineData(InvoiceStatus.Overdue)]
    public void IsOverdue_False_ForOtherStatuses(InvoiceStatus status)
    {
        Assert.False(OverdueRules.IsOverdue(status, Today.AddDays(-30), Today));
    }
}