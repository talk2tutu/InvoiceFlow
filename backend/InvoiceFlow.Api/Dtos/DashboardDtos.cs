namespace InvoiceFlow.Api.Dtos;

public record MonthlyRevenueDto(string Month, decimal Amount);
public record TopCustomerDto(string Name, decimal TotalInvoiced);

public record DashboardDto(
    decimal Outstanding, decimal Overdue, int OverdueCount, decimal PaidThisMonth,
    List<MonthlyRevenueDto> RevenueByMonth, List<TopCustomerDto> TopCustomers);