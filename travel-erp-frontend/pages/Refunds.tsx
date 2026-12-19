import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Undo2, Search, Plus, X } from 'lucide-react'
import { useInvoices } from '../hooks/useInvoices'
import { useCreateRefund, useRefunds, type RefundInput } from '../hooks/useRefunds'
import { getApiErrorMessage } from '../hooks/apiResponse'

type RefundFormValues = RefundInput

export default function Refunds() {
  const refundsQuery = useRefunds()
  const invoicesQuery = useInvoices()
  const createRefund = useCreateRefund()
  const refunds = refundsQuery.data ?? []
  const invoices = invoicesQuery.data ?? []
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RefundFormValues>({
    defaultValues: {
      invoiceId: '',
      amount: 0,
      method: 'CASH',
      bankChannel: '',
      refundDate: new Date().toISOString().slice(0, 10),
      reason: '',
      remarks: '',
      paymentId: '',
    },
  })
  const invoiceId = watch('invoiceId')
  const method = watch('method')
  const selectedInvoice = invoices.find((invoice) => invoice.id === invoiceId)
  const invoiceField = register('invoiceId', { required: 'Select an invoice.' })
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return refunds
    return refunds.filter((refund) =>
      [refund.refundNo, refund.invoice?.invoiceNo, refund.invoice?.client?.name, refund.reason]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [refunds, search])

  const submit = handleSubmit(async (values) => {
    setError('')
    try {
      await createRefund.mutateAsync({
        ...values,
        bankChannel: values.method === 'BANK' ? values.bankChannel : undefined,
        paymentId: values.paymentId || undefined,
      })
      setOpen(false)
      reset({
        invoiceId: '',
        amount: 0,
        method: 'CASH',
        bankChannel: '',
        refundDate: new Date().toISOString().slice(0, 10),
        reason: '',
        remarks: '',
        paymentId: '',
      })
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'Unable to create refund'))
    }
  })

  return (
    <div className="flex-1 p-8 bg-slate-50 overflow-y-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Undo2 className="h-5 w-5 text-rose-500" /> Refunds
          </h1>
          <p className="text-xs text-slate-400 mt-1">Create and audit invoice refunds</p>
        </div>
        <button
          onClick={() => {
            setError('')
            setOpen(true)
          }}
          className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" /> New refund
        </button>
      </div>

      {refundsQuery.error && (
        <p role="alert" className="text-sm text-rose-700">
          Unable to load refunds.
        </p>
      )}
      {invoicesQuery.error && (
        <p role="alert" className="text-sm text-rose-700">
          Unable to load invoices.
        </p>
      )}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search refund, invoice or client..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-3xs uppercase text-slate-400">
              <tr>
                <th className="px-6 py-4">Refund No</th>
                <th className="px-4 py-4">Invoice</th>
                <th className="px-4 py-4">Client</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">Type</th>
                <th className="px-4 py-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((refund) => (
                <tr key={refund.id} className="text-slate-700">
                  <td className="px-6 py-4 font-bold">{refund.refundNo}</td>
                  <td className="px-4 py-4">{refund.invoice?.invoiceNo || '-'}</td>
                  <td className="px-4 py-4">{refund.invoice?.client?.name || '-'}</td>
                  <td className="px-4 py-4">{new Date(refund.refundDate).toLocaleDateString()}</td>
                  <td className="px-4 py-4">
                    <span className="rounded-full border border-rose-100 bg-rose-50 px-2.5 py-1 font-bold text-rose-700">
                      REFUND
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right font-bold text-rose-600">-৳{refund.amount.toLocaleString()}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No refunds found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form onSubmit={submit} noValidate className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Create Refund</h2>
              <button type="button" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                Invoice
                <select
                  {...invoiceField}
                  onChange={(event) => {
                    invoiceField.onChange(event)
                    setValue('paymentId', '')
                  }}
                  className="w-full rounded-lg border p-2"
                >
                  <option value="">Select invoice</option>
                  {invoices
                    .filter((invoice) => invoice.type !== 'REFUND')
                    .map((invoice) => (
                      <option key={invoice.id} value={invoice.id}>
                        {invoice.invoiceNo} - {invoice.client?.name || 'Walk-In'}
                      </option>
                    ))}
                </select>
                {errors.invoiceId && <span className="text-rose-600">{errors.invoiceId.message}</span>}
              </label>
              <label className="space-y-1 font-semibold text-slate-600">
                Amount
                <input
                  type="number"
                  step="0.01"
                  {...register('amount', {
                    valueAsNumber: true,
                    required: 'Amount is required.',
                    min: { value: 0.01, message: 'Amount must be greater than zero.' },
                    validate: (value) => Number.isFinite(value) || 'Enter a valid amount.',
                  })}
                  className="w-full rounded-lg border p-2"
                />
                {errors.amount && <span className="text-rose-600">{errors.amount.message}</span>}
              </label>
              <label className="space-y-1 font-semibold text-slate-600">
                Refund date
                <input
                  type="date"
                  {...register('refundDate', { required: 'Refund date is required.' })}
                  className="w-full rounded-lg border p-2"
                />
                {errors.refundDate && <span className="text-rose-600">{errors.refundDate.message}</span>}
              </label>
              <label className="space-y-1 font-semibold text-slate-600">
                Method
                <select {...register('method')} className="w-full rounded-lg border p-2">
                  <option value="CASH">Cash</option>
                  <option value="BANK">Bank</option>
                </select>
              </label>
              {method === 'BANK' && (
                <label className="space-y-1 font-semibold text-slate-600">
                  Bank channel
                  <input
                    {...register('bankChannel', {
                      validate: (value) => method !== 'BANK' || Boolean(value?.trim()) || 'Bank channel is required.',
                    })}
                    className="w-full rounded-lg border p-2"
                  />
                  {errors.bankChannel && <span className="text-rose-600">{errors.bankChannel.message}</span>}
                </label>
              )}
              {selectedInvoice?.payments && selectedInvoice.payments.length > 0 && (
                <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                  Linked payment
                  <select {...register('paymentId')} className="w-full rounded-lg border p-2">
                    <option value="">None</option>
                    {selectedInvoice.payments.map((payment) => (
                      <option key={payment.id} value={payment.id}>
                        ৳{payment.amount.toLocaleString()} - {new Date(payment.receivedDate).toLocaleDateString()}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                Reason
                <input {...register('reason')} className="w-full rounded-lg border p-2" />
              </label>
              <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                Remarks
                <textarea {...register('remarks')} className="w-full rounded-lg border p-2" rows={2} />
              </label>
            </div>
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                disabled={isSubmitting}
                type="submit"
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Create refund'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
