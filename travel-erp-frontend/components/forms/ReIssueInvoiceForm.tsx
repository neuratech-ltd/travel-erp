import React, { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Calendar, DollarSign, Plus, Save, Trash2 } from 'lucide-react'
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '../ui/combobox'
import SuccessPopup from '../common/SuccessPopup'
import { IurSuggestionOptions, IurSuggestionStatus, useIurSuggestions } from './IurSuggestions'
import { useCreateReissueInvoice } from '../../hooks/useInvoices'
import { useIurImportByTicket } from '../../hooks/useIurImports'
import { getApiErrorMessage } from '../../hooks/apiResponse'
import { calculateReissueInvoiceFinancials } from '../../../backend/modules/invoice/invoice.calculations'

interface ReIssueInvoiceFormProps {
  employeesList: { id?: string; name: string }[]
  clientsList: { id: string; name: string }[]
  invoiceNo?: string
  salesDate?: string
  dueDate?: string
  ticketNo?: string
  penalties?: number
  fareDifference?: number
  taxDifference?: number
  purchasePrice?: number
  extraFee?: number
  discount?: number
  airline?: string
  route?: string
  pnr?: string
}

const ReIssueInvoiceForm = ({ employeesList, clientsList }: ReIssueInvoiceFormProps) => {
  const iur = useIurSuggestions()
  const createInvoiceMutation = useCreateReissueInvoice()
  const iurLookup = useIurImportByTicket()
  const { register, handleSubmit: validateForm } = useForm<Record<string, string>>()
  const [passengers, setPassengers] = useState([
    {
      passengerName: '',
      originalTicketNo: '',
      ticketNo: '',
      pnr: '',
      route: '',
      journeyDate: '',
      returnDate: '',
      penalties: 0,
      fareDifference: 0,
      taxDifference: 0,
    },
  ])
  const [extraFee, setExtraFee] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [validationError, setValidationError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [successDetail, setSuccessDetail] = useState('')
  const [iurMessage, setIurMessage] = useState('')
  const [loadingIur, setLoadingIur] = useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)

  const setFormValue = (name: string, value: string | undefined) => {
    if (value === undefined) return
    const field = formRef.current?.elements.namedItem(name)
    if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
      field.value = value
    }
  }

  const loadIurForTicket = async (ticketNumber: string, passengerIndex: number) => {
    if (ticketNumber.replace(/[\s-]/g, '').length < 10) return
    setLoadingIur(true)
    setIurMessage('')
    try {
      const imported = await iurLookup.mutateAsync(ticketNumber)
      const invoice = imported?.extractedData?.invoice
      const passenger = imported?.extractedData?.passenger
      const ticket = imported?.extractedData?.ticket
      const itinerary = imported?.extractedData?.itinerary?.[0]
      if (!invoice && !passenger && !ticket) throw new Error('No extracted IUR data is available')

      const value = (candidate: unknown) =>
        candidate === null || candidate === undefined || candidate === '' ? undefined : String(candidate)
      const dateValue = (candidate: unknown) => value(candidate)?.slice(0, 10)
      const airlineNames: Record<string, string> = {
        BG: 'US-Bangla Airlines', EK: 'Emirates', QR: 'Qatar Airways', SQ: 'Singapore Airlines', TK: 'Turkish Airlines',
      }
      const airline = ticket?.airline
        ? airlineNames[String(ticket.airline).toUpperCase()] ?? String(ticket.airline)
        : undefined
      setPassengers((current) =>
        current.map((passengerRow, rowIndex) =>
          rowIndex === passengerIndex
            ? {
                ...passengerRow,
                passengerName: value(invoice?.passengerName ?? passenger?.name) ?? passengerRow.passengerName,
                originalTicketNo: value(invoice?.ticketNo ?? ticket?.number) ?? passengerRow.originalTicketNo,
                pnr: value(invoice?.pnr ?? imported?.extractedData?.bookingReference) ?? passengerRow.pnr,
                route:
                  value(invoice?.route) ??
                  (itinerary?.origin && itinerary?.destination
                    ? `${itinerary.origin}-${itinerary.destination}`
                    : undefined) ??
                  passengerRow.route,
                journeyDate: dateValue(invoice?.journeyDate ?? itinerary?.date) ?? passengerRow.journeyDate,
                returnDate: dateValue(invoice?.returnDate) ?? passengerRow.returnDate,
              }
            : passengerRow,
        ),
      )
      setIurMessage(`Loaded extracted data from ${imported.fileName}. Missing values were left unchanged.`)
      setFormValue('airline', airline)
      setFormValue('originalInvoiceNo', value(invoice?.invoiceNo))
      if (invoice?.extraFee !== null && invoice?.extraFee !== undefined) setExtraFee(Number(invoice.extraFee) || 0)
      if (invoice?.discount !== null && invoice?.discount !== undefined) setDiscount(Number(invoice.discount) || 0)
    } catch (error) {
      setIurMessage(getApiErrorMessage(error, 'Unable to load IUR data'))
    } finally {
      setLoadingIur(false)
    }
  }

  const toStringValue = (value: FormDataEntryValue | null) => {
    if (value === null) {
      return ''
    }
    return String(value).trim()
  }

  const totals = useMemo(
    () => calculateReissueInvoiceFinancials(passengers, extraFee, discount),
    [discount, extraFee, passengers],
  )

  useEffect(() => {
    if (!successOpen) {
      return
    }

    const timeout = window.setTimeout(() => setSuccessOpen(false), 2500)
    return () => window.clearTimeout(timeout)
  }, [successOpen])

  const submitForm = async () => {
    const form = formRef.current
    if (!form) {
      setValidationError('Unable to access the reissue form.')
      return
    }

    const ticketNumbers = passengers.map((passenger) => passenger.ticketNo.trim()).filter(Boolean)
    if (new Set(ticketNumbers).size !== ticketNumbers.length) {
      setValidationError('Each passenger must have a unique ticket number.')
      return
    }

    setValidationError('')
    setIsSubmitting(true)

    const formData = new FormData(form)

    const invoiceData = {
      clientName: toStringValue(formData.get('clientName')),
      salesBy: toStringValue(formData.get('salesBy')),
      issueDate: toStringValue(formData.get('issueDate')),
      originalInvoiceNo: toStringValue(formData.get('originalInvoiceNo')) || undefined,
      passengers: passengers.map((passenger) => ({
        paxName: passenger.passengerName,
        originalTicketNo: passenger.originalTicketNo,
        ticketNo: passenger.ticketNo,
        pnr: passenger.pnr,
        route: passenger.route,
        journeyDate: passenger.journeyDate || undefined,
        returnDate: passenger.returnDate || undefined,
        penalties: passenger.penalties,
        fareDifference: passenger.fareDifference,
        taxDifference: passenger.taxDifference,
      })),
      extraFee,
      discount,
      airline: toStringValue(formData.get('airline')),
    }

    try {
      const result = await createInvoiceMutation.mutateAsync(invoiceData)
      const savedClientPrice = result.totalClientPrice
      if (typeof savedClientPrice !== 'number' || !Number.isFinite(savedClientPrice)) {
        throw new Error('Invoice response did not include the saved total value')
      }
      setSuccessDetail(`Invoice ${result.invoiceNo} saved with ৳${savedClientPrice.toFixed(2)} total value.`)
      setSuccessOpen(true)
      form.reset()
      setPassengers([
        {
          passengerName: '',
          originalTicketNo: '',
          ticketNo: '',
          pnr: '',
          route: '',
          journeyDate: '',
          returnDate: '',
          penalties: 0,
          fareDifference: 0,
          taxDifference: 0,
        },
      ])
      setExtraFee(0)
      setDiscount(0)
      setValidationError('')
    } catch (error) {
      console.error('Error creating invoice:', error)
      setValidationError(getApiErrorMessage(error, 'Failed to save invoice.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = validateForm(
    () => void submitForm(),
    () => setValidationError('Please complete all required fields.'),
  )

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
      <IurSuggestionStatus error={iur.error} />
      {iurMessage && <p className="text-xs text-slate-500" role="status">{loadingIur ? 'Loading IUR data...' : iurMessage}</p>}
      <IurSuggestionOptions id={iur.listId('passengerName')} values={iur.values('passengerName')} />
      <IurSuggestionOptions id={iur.listId('ticketNo')} values={iur.values('ticketNo')} />
      <IurSuggestionOptions id={iur.listId('pnr')} values={iur.values('pnr')} />
      <IurSuggestionOptions id={iur.listId('route')} values={iur.values('route')} />
      <IurSuggestionOptions id={iur.listId('extraFee')} values={iur.values('extraFee')} />
      <IurSuggestionOptions id={iur.listId('discount')} values={iur.values('discount')} />
      <SuccessPopup
        open={successOpen}
        title="Reissue invoice saved"
        message="The reissue invoice was created successfully."
        detail={successDetail}
        onClose={() => setSuccessOpen(false)}
      />

      <div className="bg-white p-6 rounded-2xl border border-slate-200/60 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div>
          <label className="block text-slate-500 font-bold mb-1">Search Client *</label>
          <Combobox items={clientsList}>
            <ComboboxInput {...register('clientName', { required: 'Client is required.' })} placeholder="Select a client" />
            <ComboboxContent>
              <ComboboxEmpty>No items found.</ComboboxEmpty>
              <ComboboxList>
                {(item) => (
                  <ComboboxItem key={item.id} value={item.name}>
                    {item.name}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
        <div>
          <label className="block text-slate-500 font-bold mb-1">Sales By</label>
          <select
            {...register('salesBy')}
            // value={salesBy}
            // onChange={(e) => setSalesBy(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
          >
            <option value="Select Employee">Select Employee</option>
            {employeesList.map((emp) => (
              <option key={emp.id} value={emp.name}>
                {emp.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-500 font-bold mb-1">Invoice Date</label>
          <input
            {...register('issueDate')}
            type="date"
            // value={salesDate}
            // onChange={(e) => setSalesDate(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
          />
        </div>
        <div>
          <label className="block text-slate-500 font-bold mb-1">Original Invoice No (Optional)</label>
          <input
            {...register('originalInvoiceNo')}
            placeholder="Reference to the replaced invoice"
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
          />
        </div>
      </div>

      {/* Reissue passengers and pricing */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/60 space-y-4">
        <h3 className="text-xs font-bold text-slate-700 tracking-wider uppercase border-b border-slate-100 pb-2">
          Reissue Difference Calculations
        </h3>
        {passengers.map((passenger, index) => (
          <div key={index} className="border border-slate-100 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Passenger {index + 1}</span>
              {passengers.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPassengers(passengers.filter((_, row) => row !== index))}
                  className="text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              {(['passengerName', 'originalTicketNo', 'ticketNo', 'pnr', 'route'] as const).map((field) => (
                <div key={field}>
                  {(() => {
                    const fieldRegistration = register(`passengers.${index}.${field}`, {
                      required:
                        field === 'originalTicketNo'
                          ? false
                          : `${field === 'passengerName' ? 'Passenger name' : field.toUpperCase()} is required.`,
                    })
                    return (
                      <>
                  <label className="block text-slate-500 font-bold mb-1">
                    {field === 'passengerName'
                      ? 'Passenger Name *'
                      : field === 'originalTicketNo'
                        ? 'Original Ticket No (IUR Lookup)'
                        : field === 'ticketNo'
                          ? 'New Ticket No *'
                          : `${field.toUpperCase()}${field === 'pnr' || field === 'route' ? ' *' : ''}`}
                  </label>
                  <input
                    list={
                      field === 'originalTicketNo'
                        ? iur.listId('ticketNo')
                        : field === 'ticketNo'
                          ? undefined
                          : iur.listId(field)
                    }
                    value={passenger[field]}
                    {...fieldRegistration}
                    onChange={(event) =>
                      (fieldRegistration.onChange(event),
                      field === 'originalTicketNo'
                        ? (setPassengers(
                            passengers.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, [field]: event.target.value } : row,
                            ),
                          ),
                          void loadIurForTicket(event.target.value, index))
                        : setPassengers(
                            passengers.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, [field]: event.target.value } : row,
                            ),
                          ))
                    }
                    className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
                  />
                      </>
                    )
                  })()}
                </div>
              ))}
              {(['penalties', 'fareDifference', 'taxDifference'] as const).map((field) => (
                <div key={field}>
                  <label className="block text-slate-500 font-bold mb-1">{field.replace(/([A-Z])/g, ' $1')}</label>
                  <input
                    type="number"
                    value={passenger[field]}
                    onChange={(event) =>
                      setPassengers(
                        passengers.map((row, rowIndex) =>
                          rowIndex === index ? { ...row, [field]: Number(event.target.value) || 0 } : row,
                        ),
                      )
                    }
                    className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
                  />
                </div>
              ))}
              <div className="bg-slate-100 rounded-lg p-2 flex items-center font-bold text-slate-600">
                Purchase: ৳{totals.passengerFinancials[index]?.purchaseCost.toFixed(2)}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {(['journeyDate', 'returnDate'] as const).map((field) => (
                <div key={field}>
                  <label className="block text-slate-500 font-bold mb-1">
                    {field === 'journeyDate' ? 'New Journey Date' : 'New Return Date'}
                  </label>
                  <input
                    type="date"
                    value={passenger[field]}
                    onChange={(event) =>
                      setPassengers(
                        passengers.map((row, rowIndex) =>
                          rowIndex === index ? { ...row, [field]: event.target.value } : row,
                        ),
                      )
                    }
                    className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setPassengers([
              ...passengers,
              {
                passengerName: '',
                originalTicketNo: '',
                ticketNo: '',
                pnr: '',
                route: '',
                journeyDate: '',
                returnDate: '',
                penalties: 0,
                fareDifference: 0,
                taxDifference: 0,
              },
            ])
          }
          className="flex items-center gap-1.5 px-4 py-2 border border-dashed border-blue-300 text-blue-600 rounded-xl text-xs font-bold"
        >
          <Plus className="h-4 w-4" /> Add Passenger
        </button>
        {validationError && (
          <p className="text-red-600 text-xs font-semibold" role="alert">
            {validationError}
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-500 font-bold mb-1">Total Purchase Price</label>
            <input
              type="number"
              value={totals.totalPurchaseCost}
              readOnly
              className="w-full border border-slate-200 rounded-lg p-2 bg-slate-100 text-slate-600 outline-none font-bold"
            />
          </div>
          <div>
            <label className="block text-slate-500 font-bold mb-1">Client Reissue Markup (Extra Fee)</label>
            <input
              {...register('extraFee')}
              type="number"
              list={iur.listId('extraFee')}
              onChange={(e) => setExtraFee(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
            />
          </div>
          <div>
            <label className="block text-slate-500 font-bold mb-1">Reissue Discount</label>
            <input
              {...register('discount')}
              type="number"
              list={iur.listId('discount')}
              onChange={(e) => setDiscount(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
            />
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-2 flex flex-col justify-center">
            <span className="block text-4xs font-bold text-blue-500 uppercase">Reissue Net Profit</span>
            <span className="text-sm font-black text-blue-700">৳{totals.totalProfit.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200/60 space-y-4">
        <h3 className="text-xs font-bold text-slate-700 tracking-wider uppercase border-b border-slate-100 pb-2">
          Ticketing Details
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-500 font-bold mb-1">Airline</label>
            <select
              {...register('airline')}
              className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
            >
              <option>Emirates</option>
              <option>Qatar Airways</option>
              <option>Singapore Airlines</option>
              <option>Turkish Airlines</option>
              <option>US-Bangla Airlines</option>
            </select>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pb-8">
        <button
          type="button"
          // onClick={() => onNavigateToTab('dashboard')}
          className="px-6 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-xl text-xs font-bold cursor-pointer transition-all hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-lg shadow-blue-500/20"
        >
          {isSubmitting ? 'Saving Reissue Invoice...' : 'Save Reissue Invoice'}
        </button>
      </div>
    </form>
  )
}

export default ReIssueInvoiceForm
