import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  useCreateEmployee,
  useEmployee,
  useUpdateEmployee,
  type EmployeeInput,
} from '../../hooks/useEmployees'
import { getApiErrorMessage } from '../../hooks/apiResponse'

interface EmployeeFormProps {
  setIsModalOpen: (isOpen: boolean) => void
  id?: string
}

const today = () => new Date().toISOString().split('T')[0]

const EmployeeForm = ({ setIsModalOpen, id }: EmployeeFormProps) => {
  const employeeQuery = useEmployee(id)
  const createEmployee = useCreateEmployee()
  const updateEmployee = useUpdateEmployee()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeInput>({
    defaultValues: {
      name: '',
      email: '',
      designation: '',
      department: 'Sales & Marketing',
      phone: '',
      joiningDate: today(),
      status: 'ACTIVE',
    },
  })

  useEffect(() => {
    if (!employeeQuery.data) return
    reset({
      name: employeeQuery.data.name ?? '',
      email: employeeQuery.data.email ?? '',
      designation: employeeQuery.data.designation ?? '',
      department: employeeQuery.data.department ?? 'Sales & Marketing',
      phone: employeeQuery.data.phone ?? '',
      joiningDate: employeeQuery.data.joiningDate
        ? new Date(employeeQuery.data.joiningDate).toISOString().split('T')[0]
        : today(),
      status: employeeQuery.data.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    })
  }, [employeeQuery.data, reset])

  const onSubmit = async (values: EmployeeInput) => {
    setServerError('')
    const payload = {
      ...values,
      email: values.email || undefined,
      phone: values.phone || undefined,
      designation: values.designation || undefined,
      joiningDate: values.joiningDate ? new Date(values.joiningDate).toISOString() : undefined,
    }
    try {
      if (id) await updateEmployee.mutateAsync({ id, input: payload })
      else await createEmployee.mutateAsync(payload)
      setIsModalOpen(false)
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Unable to save employee.'))
    }
  }

  const status = watch('status')

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 space-y-4" noValidate>
      {serverError && <p className="text-xs text-rose-600" role="alert">{serverError}</p>}
      {employeeQuery.isError && <p className="text-xs text-rose-600" role="alert">Unable to load employee details.</p>}
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Employee Full Name *</label>
        <input
          type="text"
          placeholder="e.g. Haji Mohammad Selim"
          {...register('name', { required: 'Employee name is required.' })}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
        {errors.name && <p className="text-xs text-rose-600">{errors.name.message}</p>}
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Job Designation</label>
        <input
          type="text"
          placeholder="e.g. Senior Medical Travel Advisor"
          {...register('designation')}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Department</label>
        <select
          {...register('department', { required: 'Department is required.' })}
          className="w-full border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-700 outline-none"
        >
          <option value="Administration">Administration</option>
          <option value="Sales & Marketing">Sales & Marketing</option>
          <option value="Reservations">Reservations</option>
          <option value="Visa Desk">Visa Desk</option>
          <option value="Accounts & Audit">Accounts & Audit</option>
          <option value="Medical Desk">Medical Coordination Desk</option>
        </select>
        {errors.department && <p className="text-xs text-rose-600">{errors.department.message}</p>}
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Email Address</label>
        <input
          type="email"
          placeholder="e.g. selim@welcaretrip.com"
          {...register('email', {
            validate: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || 'Enter a valid email address.',
          })}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
        {errors.email && <p className="text-xs text-rose-600">{errors.email.message}</p>}
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Contact Number</label>
        <input
          type="text"
          {...register('phone')}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Joining Date</label>
        <input
          type="date"
          {...register('joiningDate', { validate: (value) => !value || !Number.isNaN(Date.parse(value)) || 'Enter a valid date.' })}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white outline-none"
        />
        {errors.joiningDate && <p className="text-xs text-rose-600">{errors.joiningDate.message}</p>}
      </div>
      <div>
        <label className="block text-4xs font-bold text-slate-400 uppercase mb-1">Status</label>
        <div className="flex gap-4 mt-1">
          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="radio"
              checked={status === 'ACTIVE'}
              onChange={() => setValue('status', 'ACTIVE', { shouldValidate: true })}
              className="text-emerald-600 focus:ring-emerald-500"
            />
            Active
          </label>
          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="radio"
              checked={status === 'INACTIVE'}
              onChange={() => setValue('status', 'INACTIVE', { shouldValidate: true })}
              className="text-rose-600 focus:ring-emerald-500"
            />
            Inactive / On Leave
          </label>
        </div>
      </div>
      <div className="pt-6 flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting || employeeQuery.isLoading}
          className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          {id ? 'SAVE DETAILS' : 'CREATE ACCOUNT'}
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

export default EmployeeForm
