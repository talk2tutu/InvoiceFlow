export type MonthlyRevenue = { month: string; amount: number }
export type TopCustomer = { name: string; totalInvoiced: number }

export type Dashboard = {
  outstanding: number
  overdue: number
  overdueCount: number
  paidThisMonth: number
  revenueByMonth: MonthlyRevenue[]
  topCustomers: TopCustomer[]
}

export type Customer = {
  id: number
  name: string
  email: string | null
  phone: string | null
  address: string | null
  createdAt: string
}

// Carries the API's validation messages (e.g. "The Name field is required.")
export class ApiError extends Error {
  fieldErrors: Record<string, string[]>
  constructor(message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.fieldErrors = fieldErrors
  }
}

export async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json() as Promise<T>
}

export async function sendJson<T>(url: string, method: 'POST' | 'PUT', body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    const problem = await res.json().catch(() => null)
    throw new ApiError(problem?.detail ?? problem?.title ?? `Request failed (${res.status})`, problem?.errors ?? {})
  }
  return res.status === 204 ? (undefined as T) : (res.json() as Promise<T>)
}

const nzd = new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD' })
export const formatNzd = (amount: number) => nzd.format(amount)
export type InvoiceStatus = 'Draft' | 'Sent' | 'PartiallyPaid' | 'Paid' | 'Overdue' | 'Void'

export type InvoiceSummary = {
  id: number
  invoiceNumber: string
  customerId: number
  customerName: string
  issueDate: string
  dueDate: string
  status: InvoiceStatus
  total: number
  amountPaid: number
  balance: number
}

// Today's date as yyyy-mm-dd in the user's local time
export const todayIso = () => new Date().toLocaleDateString('en-CA')