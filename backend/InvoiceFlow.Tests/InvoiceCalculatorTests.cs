using InvoiceFlow.Api.Services;
using Xunit;

namespace InvoiceFlow.Tests;

public class InvoiceCalculatorTests
{
    [Fact]
    public void LineTotal_MultipliesQuantityByUnitPrice()
    {
        Assert.Equal(59.97m, InvoiceCalculator.LineTotal(3, 19.99m));
    }

    [Fact]
    public void Calculate_AddsFifteenPercentGst()
    {
        var (subtotal, gst, total) = InvoiceCalculator.Calculate([(1m, 85m), (2.5m, 90m)]);

        Assert.Equal(310m, subtotal);
        Assert.Equal(46.50m, gst);
        Assert.Equal(356.50m, total);
    }

    [Fact]
    public void Calculate_RoundsGstToTwoDecimalPlaces()
    {
        // 0.10 x 15% = 0.015, which rounds up to 0.02
        var (_, gst, total) = InvoiceCalculator.Calculate([(1m, 0.10m)]);

        Assert.Equal(0.02m, gst);
        Assert.Equal(0.12m, total);
    }

    [Fact]
    public void Calculate_WithNoLines_ReturnsZero()
    {
        var (subtotal, gst, total) = InvoiceCalculator.Calculate([]);

        Assert.Equal(0m, subtotal);
        Assert.Equal(0m, gst);
        Assert.Equal(0m, total);
    }

    [Theory]
    [InlineData(1, "INV-0001")]
    [InlineData(42, "INV-0042")]
    [InlineData(12345, "INV-12345")]
    public void FormatInvoiceNumber_PadsToFourDigits(int sequence, string expected)
    {
        Assert.Equal(expected, InvoiceCalculator.FormatInvoiceNumber(sequence));
    }
}