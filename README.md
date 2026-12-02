# InvoiceFlow

![CI](https://github.com/talk2tutu/InvoiceFlow/actions/workflows/ci.yml/badge.svg)

A full-stack invoice and payment tracker for small New Zealand businesses. Create invoices with automatic 15% GST, record part or full payments, and let a daily background job flag overdue invoices.

![Dashboard](docs/screenshots/dashboard.png)

## Features

- **Customers**: create, search (case-insensitive, server-side) and validate customer records
- **Invoices**: line items with server-calculated subtotal, GST and total, plus auto-numbering (`INV-0001`)
- **Invoice lifecycle**: Draft → Sent → Partially Paid → Paid, with Overdue and Void states
- **Payments**: business rules prevent overpayment and payments on draft, void or paid invoices
- **Overdue reminders**: a hosted background service runs daily (in NZ time), marks overdue invoices and records reminders
- **Dashboard**: outstanding and overdue totals, payments this month, a 6-month revenue chart and top customers
- **API docs**: interactive OpenAPI documentation with Scalar

| Invoices | New invoice with live GST preview |
|---|---|
| ![Invoices](docs/screenshots/invoices.png) | ![New invoice](docs/screenshots/new-invoice.png) |

| Customers |
|---|
| ![Customers](docs/screenshots/customers.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core Web API (.NET 11), C#, Entity Framework Core |
| Database | PostgreSQL |
| Frontend | React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Recharts |
| Testing | xUnit (23 unit tests) |
| CI | GitHub Actions |

## Design decisions

- **Money is stored as `decimal(18,2)`** and rounded with `MidpointRounding.AwayFromZero`, never `double`, to avoid floating-point errors in totals.
- **Business rules live in small pure classes** (`InvoiceCalculator`, `PaymentRules`, `OverdueRules`), separate from controllers, so they can be unit tested without a database.
- **The server is the source of truth for totals.** The React form shows a live GST preview, but the API recalculates everything.
- **DTOs** keep the database models separate from the API contract.
- **Validation errors** use the standard ProblemDetails format, and the frontend shows them next to the relevant field.
- **Time zone aware**: "today" is calculated in `Pacific/Auckland`, so invoices aren't marked overdue early because of UTC.

## Running locally

**Prerequisites:** .NET 11 SDK, Node.js (LTS), PostgreSQL

```bash
# 1. Clone
git clone https://github.com/talk2tutu/InvoiceFlow.git
cd InvoiceFlow

# 2. API (update the connection string in appsettings.Development.json if needed)
cd backend/InvoiceFlow.Api
dotnet tool install --global dotnet-ef
dotnet ef database update
dotnet run
# API docs: http://localhost:5132/scalar

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev
# App: http://localhost:5173
```

## Running tests

```bash
dotnet test
```

## Project structure

```
backend/
  InvoiceFlow.Api/     Controllers, DTOs, EF Core models, services, migrations
  InvoiceFlow.Tests/   xUnit tests for invoice, payment and overdue rules
frontend/              React + TypeScript single-page app
docs/screenshots/      Images used in this README
```

## What I'd add next

- Authentication with ASP.NET Core Identity and JWT, so each business sees only its own data
- Email delivery for reminders (for example SendGrid)
- PDF invoice export
- Integration tests with Testcontainers for PostgreSQL
- Docker Compose for one-command local setup

## About

Built by **Mini Manoj**, a full-stack developer (React, TypeScript, C#/.NET, PostgreSQL) and ISTQB-certified tester based in Auckland.