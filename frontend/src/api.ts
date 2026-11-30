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

export async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json() as Promise<T>
}

const nzd = new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD' })
export const formatNzd = (amount: number) => nzd.format(amount)