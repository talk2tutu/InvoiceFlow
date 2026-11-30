namespace InvoiceFlow.Api.Services;

public static class InvoiceCalculator
{
    public const decimal GstRate = 0.15m; // NZ GST

    public static decimal LineTotal(decimal quantity, decimal unitPrice) =>
        Math.Round(quantity * unitPrice, 2, MidpointRounding.AwayFromZero);

    public static (decimal Subtotal, decimal Gst, decimal Total) Calculate(
        IEnumerable<(decimal Quantity, decimal UnitPrice)> lines)
    {
        var subtotal = lines.Sum(l => LineTotal(l.Quantity, l.UnitPrice));
        var gst = Math.Round(subtotal * GstRate, 2, MidpointRounding.AwayFromZero);
        return (subtotal, gst, subtotal + gst);
    }

    public static string FormatInvoiceNumber(int sequence) => $"INV-{sequence:D4}";
}