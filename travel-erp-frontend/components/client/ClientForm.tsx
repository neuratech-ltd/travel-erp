import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useClient, useCreateClient, useUpdateClient, type ClientInput } from '../../hooks/useClients'
import { getApiErrorMessage } from '../../hooks/apiResponse'

interface ClientFormProps {
  setIsModalOpen: (isOpen: boolean) => void
  id?: string
}

const ClientForm = ({ setIsModalOpen, id }: ClientFormProps) => {
  const clientQuery = useClient(id)
  const createClient = useCreateClient()
  const updateClient = useUpdateClient()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ClientInput>({
    defaultValues: { name: '', email: '', passportNumber: '', phone: '', address: '' },
  })

  useEffect(() => {
    if (!clientQuery.data) return
    reset({
      name: clientQuery.data.name ?? '',
      email: clientQuery.data.email ?? '',
      passportNumber: clientQuery.data.passportNumber ?? '',
      phone: clientQuery.data.phone ?? '',
      address: clientQuery.data.address ?? '',
    })
  }, [clientQuery.data, reset])

  const onSubmit = async (values: ClientInput) => {
    setServerError('')
    try {
      if (id) await updateClient.mutateAsync({ id, input: values })
      else await createClient.mutateAsync(values)
      setIsModalOpen(false)
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Unable to save client.'))
    }
  }

  return (
    <form className="flex-1 overflow-y-auto p-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      {serverError && <p className="text-xs text-rose-600" role="alert">{serverError}</p>}
      {clientQuery.isError && <p className="text-xs text-rose-600" role="alert">Unable to load client details.</p>}
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Client Full Name *</label>
        <input
          type="text"
          placeholder="e.g. Haji Mohammad Selim"
          {...register('name', { required: 'Client name is required.' })}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
        {errors.name && <p className="text-xs text-rose-600">{errors.name.message}</p>}
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Email</label>
        <input
          type="email"
          placeholder="e.g. selim@welcaretrip.com"
          {...register('email', {
            required: 'Email is required.',
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address.' },
          })}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
        {errors.email && <p className="text-xs text-rose-600">{errors.email.message}</p>}
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Passport Number</label>
        <input
          type="text"
          placeholder="e.g. A12345678"
          {...register('passportNumber')}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Contact Number</label>
        <input
          type="text"
          placeholder="e.g. +88017XXXXXXXX"
          {...register('phone')}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Address</label>
        <input
          type="text"
          placeholder="Address"
          {...register('address')}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
      </div>
      <div className="pt-6 flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting || clientQuery.isLoading}
          className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          {id ? 'Update Client' : 'Add Client'}
        </button>
        <button
          type="button"
          onClick={() => setIsModalOpen(false)}
          className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
        >
          CANCEL
        </button>
      </div>
    </form>
  )
}

export default ClientForm
