import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { ShieldAlert, Hotel, Ship, Plus, Trash2 } from 'lucide-react'
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '../ui/combobox'
import SuccessPopup from '../common/SuccessPopup'
import { useCreateHotelInvoice, useCreateVisaInvoice } from '../../hooks/useInvoices'
import { getApiErrorMessage } from '../../hooks/apiResponse'
import { calculateHotelVisaFinancials } from '../../../backend/modules/invoice/invoice.calculations'

interface HotelAndVisaFormProps {
  bookingType: 'Hotel' | 'Visa'
  loading: boolean
  employeesList: { id?: string; name: string }[]
  clientsList: { id: string; name: string }[]
}

const HotelAndVisaForm = ({ bookingType, loading, employeesList, clientsList }: HotelAndVisaFormProps) => {
  const createHotelInvoice = useCreateHotelInvoice()
  const createVisaInvoice = useCreateVisaInvoice()
  const {
    register,
    handleSubmit: validateForm,
    reset,
    formState: { errors },
  } = useForm<Record<string, string>>()
  const formRef = useRef<HTMLFormElement>(null)
  const [hotelNights, setHotelNights] = useState(1)
  const [hotelCost, setHotelCost] = useState(0)
  const [hotelSale, setHotelSale] = useState(0)
  const [visaCost, setVisaCost] = useState(0)
  const [visaSale, setVisaSale] = useState(0)
  const [customerCount, setCustomerCount] = useState(1)
  const [services, setServices] = useState([{ name: '', costPrice: 0, salePrice: 0 }])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [successDetail, setSuccessDetail] = useState('')
  const [formError, setFormError] = useState('')

  const { purchaseCost: currentPurchasePrice, clientPrice: currentClientPrice, profit: currentProfit } =
    useMemo(
      () =>
        calculateHotelVisaFinancials({
          bookingType,
          hotelServices: services,
          hotelCost,
          hotelSale,
          nights: hotelNights,
          customerCount,
          visaCost,
          visaSale,
          discount: 0,
          extraFee: 0,
        }),
      [
        bookingType,
        customerCount,
        hotelCost,
        hotelNights,
        hotelSale,
        services,
        visaCost,
        visaSale,
      ],
    )

  useEffect(() => {
    if (!successOpen) {
      return
    }

    const timeout = window.setTimeout(() => setSuccessOpen(false), 2500)
    return () => window.clearTimeout(timeout)
  }, [successOpen])

  const toStringValue = (value: FormDataEntryValue | null) => {
    if (value === null) {
      return ''
    }

    return String(value).trim()
  }

  const submitForm = async () => {
    const form = formRef.current
    if (!form) {
      setFormError('Unable to access the booking form.')
      return
    }

    setIsSubmitting(true)
    setFormError('')

    const formData = new FormData(form)
    const invoiceData = {
      bookingType,
      clientName: toStringValue(formData.get('clientName')),
      reference: toStringValue(formData.get('reference')),
      salesDate: toStringValue(formData.get('salesDate')),
      dueDate: toStringValue(formData.get('dueDate')),
      paxName: toStringValue(formData.get('paxName')),
      route:
        bookingType === 'Hotel' ? toStringValue(formData.get('hotelName')) : toStringValue(formData.get('visaCountry')),
      hotelName: toStringValue(formData.get('hotelName')),
      roomType: toStringValue(formData.get('roomType')),
      nights: bookingType === 'Hotel' ? hotelNights : undefined,
      hotelCost,
      hotelSale,
      customerCount: bookingType === 'Hotel' ? customerCount : undefined,
      services: bookingType === 'Hotel' ? services : undefined,
      visaCountry: toStringValue(formData.get('visaCountry')),
      visaNo: toStringValue(formData.get('visaNo')),
      passportNo: bookingType === 'Visa' ? toStringValue(formData.get('passportNo')) : undefined,
      contactNo: bookingType === 'Visa' ? toStringValue(formData.get('contactNo')) : undefined,
      email: bookingType === 'Visa' ? toStringValue(formData.get('email')) : undefined,
      dob: bookingType === 'Visa' ? toStringValue(formData.get('dob')) : undefined,
      passportIssueDate:
        bookingType === 'Visa' ? toStringValue(formData.get('passportIssueDate')) : undefined,
      passportExpiryDate:
        bookingType === 'Visa' ? toStringValue(formData.get('passportExpiryDate')) : undefined,
      visaCost,
      visaSale,
    }

    try {
      const result = await (bookingType === 'Hotel' ? createHotelInvoice : createVisaInvoice).mutateAsync(invoiceData)
      const savedClientPrice = result.totalClientPrice
      if (typeof savedClientPrice !== 'number' || !Number.isFinite(savedClientPrice)) {
        throw new Error('Invoice response did not include the saved revenue')
      }
      setSuccessDetail(
        `Invoice ${result.invoiceNo || 'number generated'} saved with ৳${savedClientPrice.toFixed(2)} revenue.`,
      )
      setSuccessOpen(true)
      form.reset()
      reset()
      setHotelNights(1)
      setHotelCost(0)
      setHotelSale(0)
      setVisaCost(0)
      setVisaSale(0)
      setCustomerCount(1)
      setServices([{ name: '', costPrice: 0, salePrice: 0 }])
    } catch (error) {
      console.error('Error creating invoice:', error)
      setFormError(getApiErrorMessage(error, 'Failed to save booking invoice.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = validateForm(
    () => void submitForm(),
    (formErrors) => {
      const message = Object.values(formErrors).find((fieldError) => fieldError?.message)?.message
      setFormError(typeof message === 'string' ? message : 'Please correct the highlighted form fields.')
    },
  )

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
      <SuccessPopup
        open={successOpen}
        title="Booking invoice saved"
        message="The hotel or visa invoice was created successfully."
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
            {...register('reference', { required: 'Sales employee is required.' })}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
          >
            <option value="">Select Employee</option>
            {employeesList.map((employee) => (
              <option key={employee.id} value={employee.name}>
                {employee.name}
              </option>
            ))}
          </select>
        </div>
        {(formError || errors.clientName || errors.reference) && (
          <p className="text-xs font-semibold text-rose-600" role="alert">
            {formError || errors.clientName?.message || errors.reference?.message}
          </p>
        )}
        <div className="flex items-end pb-1.5">
          <span className="text-3xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-2.5 rounded-lg w-full flex items-center justify-center gap-1">
            <ShieldAlert className="h-3.5 w-3.5" />
            Real-time outstanding check active
          </span>
        </div>
      </div>

      {/* Dynamic Service Inputs */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/60 space-y-4">
        <h3 className="text-xs font-bold text-slate-700 tracking-wider uppercase border-b border-slate-100 pb-2">
          {bookingType === 'Hotel' ? 'Hotel Booking specifics' : 'Visa Processing specifics'}
        </h3>

        <input type="hidden" name="bookingType" value={bookingType} />

        {bookingType === 'Hotel' ? (
          <div className="space-y-4 text-xs animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-slate-500 font-bold mb-1">Customer Number</label>
                <input
                  type="number"
                  min={1}
                  value={customerCount}
                  onChange={(e) => setCustomerCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-bold mb-1">Hotel Name</label>
                <input
                  type="text"
                  name="hotelName"
                  className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-bold mb-1">Room Type</label>
                <input
                  type="text"
                  name="roomType"
                  className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
                />
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Hotel Services</span>
                <button
                  type="button"
                  onClick={() => setServices([...services, { name: '', costPrice: 0, salePrice: 0 }])}
                  className="flex items-center gap-1 text-blue-600 font-bold"
                >
                  <Plus className="h-3.5 w-3.5" /> Add service
                </button>
              </div>
              {services.map((service, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div>
                    <label className="block text-slate-500 font-bold mb-1">Service</label>
                    <input
                      value={service.name}
                      onChange={(e) =>
                        setServices(
                          services.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, name: e.target.value } : row,
                          ),
                        )
                      }
                      className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-bold mb-1">Buy Price / Customer</label>
                    <input
                      type="number"
                      value={service.costPrice}
                      onChange={(e) =>
                        setServices(
                          services.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, costPrice: Number(e.target.value) || 0 } : row,
                          ),
                        )
                      }
                      className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-bold mb-1">Sell Price / Customer</label>
                    <input
                      type="number"
                      value={service.salePrice}
                      onChange={(e) =>
                        setServices(
                          services.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, salePrice: Number(e.target.value) || 0 } : row,
                          ),
                        )
                      }
                      className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50"
                    />
                  </div>
                  {services.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setServices(services.filter((_, rowIndex) => rowIndex !== index))}
                      className="text-red-500 pb-2"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Staying Nights</label>
              <input
                type="number"
                name="nights"
                min={1}
                defaultValue={1}
                onChange={(e) => setHotelNights(Number(e.target.value) || 1)}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Night Price Cost (Buy)</label>
              <input
                type="number"
                name="hotelCost"
                onChange={(e) => setHotelCost(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Night Price Sale (Sell)</label>
              <input
                type="number"
                name="hotelSale"
                onChange={(e) => setHotelSale(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none font-bold"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs animate-fade-in">
            <div>
              <label className="block text-slate-500 font-bold mb-1">Applicant Name *</label>
              <input
                {...register('paxName', { required: 'Applicant name is required.' })}
                type="text"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Passport Number *</label>
              <input
                {...register('passportNo', { required: 'Passport number is required.' })}
                type="text"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Date of Birth</label>
              <input
                {...register('dob')}
                type="date"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Contact Number</label>
              <input
                {...register('contactNo')}
                type="tel"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Email</label>
              <input
                {...register('email')}
                type="email"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Passport Issue Date</label>
              <input
                {...register('passportIssueDate')}
                type="date"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Passport Expiry Date</label>
              <input
                {...register('passportExpiryDate')}
                type="date"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visiting Country</label>
              <input
                type="text"
                name="visaCountry"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visa Reference No</label>
              <input
                type="text"
                name="visaNo"
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visa Processing Fee (Buy)</label>
              <input
                type="number"
                name="visaCost"
                onChange={(e) => setVisaCost(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Client Sales Price (Sell)</label>
              <input
                type="number"
                name="visaSale"
                onChange={(e) => setVisaSale(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none font-bold"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-50 pt-6 text-center">
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
            <span className="block text-4xs font-bold text-slate-400 uppercase">Gross Purchase Cost</span>
            <span className="text-sm font-black text-slate-700">৳{currentPurchasePrice.toFixed(2)}</span>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
            <span className="block text-4xs font-bold text-slate-400 uppercase">Voucher Revenue</span>
            <span className="text-sm font-black text-slate-700">৳{currentClientPrice.toFixed(2)}</span>
          </div>
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl">
            <span className="block text-4xs font-bold text-blue-500 uppercase">Net Profit Margin</span>
            <span className="text-sm font-black text-blue-700">৳{currentProfit.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pb-8">
        <button
          type="button"
          className="px-6 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-xl text-xs font-bold cursor-pointer hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || isSubmitting}
          className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-lg shadow-indigo-500/20 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving Booking Invoice...' : 'Save Booking Invoice'}
        </button>
      </div>
    </form>
  )
}

export default HotelAndVisaForm
