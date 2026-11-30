using InvoiceFlow.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace InvoiceFlow.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceLineItem> InvoiceLineItems => Set<InvoiceLineItem>();
    public DbSet<Payment> Payments => Set<Payment>();

    public DbSet<Reminder> Reminders => Set<Reminder>();
    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        // All money values stored with 2 decimal places
        builder.Properties<decimal>().HavePrecision(18, 2);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Invoice>().HasIndex(i => i.InvoiceNumber).IsUnique();
        modelBuilder.Entity<Invoice>().Property(i => i.Status).HasConversion<string>();
    }
}