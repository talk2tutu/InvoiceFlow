import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, getJson, sendJson, type Customer } from '../api.ts'

const emptyForm = { name: '', email: '', phone: '', address: '' }

function Field({ label, value, onChange, error, type = 'text' }: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  type?: string
}) {
  return (
    <label className="block text-sm">
      <span className="text-slate-600">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`mt-1 w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-200 ${
          error ? 'border-red-400' : 'border-slate-300'
        }`}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  )
}

export default function CustomersPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)

  const { data: customers, isPending, error } = useQuery({
    queryKey: ['customers', search],
    queryFn: () => getJson<Customer[]>(`/api/customers?search=${encodeURIComponent(search)}`),
    placeholderData: keepPreviousData, // keep the old list visible while typing
  })

  const addCustomer = useMutation({
    mutationFn: () =>
      sendJson<Customer>('/api/customers', 'POST', {
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        address: form.address || null,
      }),
    onSuccess: () => {
      setForm(emptyForm)
      queryClient.invalidateQueries({ queryKey: ['customers'] })
    },
  })

  const fieldErrors = addCustomer.error instanceof ApiError ? addCustomer.error.fieldErrors : {}
  const update = (key: keyof typeof emptyForm) => (value: string) => setForm({ ...form, [key]: value })

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Customers</h2>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <input
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200"
          />

          {isPending && <p className="text-sm text-slate-500">Loading…</p>}
          {error && <p className="text-sm text-red-600">Could not load customers: {error.message}</p>}

          {customers && customers.length === 0 && (
            <p className="text-sm text-slate-500">No customers found.</p>
          )}

          {customers && customers.length > 0 && (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 font-medium">Name</th>
                  <th className="py-2 font-medium">Email</th>
                  <th className="py-2 font-medium">Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 font-medium">{c.name}</td>
                    <td className="py-2 text-slate-600">{c.email ?? '—'}</td>
                    <td className="py-2 text-slate-600">{c.phone ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-4 font-medium">Add customer</h3>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              addCustomer.mutate()
            }}
          >
            <Field label="Name *" value={form.name} onChange={update('name')} error={fieldErrors.Name?.[0]} />
            <Field label="Email" type="email" value={form.email} onChange={update('email')} error={fieldErrors.Email?.[0]} />
            <Field label="Phone" value={form.phone} onChange={update('phone')} error={fieldErrors.Phone?.[0]} />
            <Field label="Address" value={form.address} onChange={update('address')} error={fieldErrors.Address?.[0]} />

            {addCustomer.error && Object.keys(fieldErrors).length === 0 && (
              <p className="text-sm text-red-600">{addCustomer.error.message}</p>
            )}

            <button
              type="submit"
              disabled={addCustomer.isPending}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {addCustomer.isPending ? 'Saving…' : 'Add customer'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}