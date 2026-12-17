import { Ship } from 'lucide-react'
import TitleCard from '../components/common/TitleCard'
import VisaBookingForm from '../components/forms/VisaBookingForm'
import { useClients } from '../hooks/useClients'
import { useEmployees } from '../hooks/useEmployees'

export default function VisaInvoice() {
  const { data: employeesList = [], isLoading: employeesLoading } = useEmployees()
  const { data: clientsList = [], isLoading: clientsLoading } = useClients()
  const loading = employeesLoading || clientsLoading

  return (
    <div className="flex-1 p-8 bg-slate-50 overflow-y-auto space-y-6 animate-fade-in">
      <div className="bg-white p-6 rounded-2xl border border-slate-200/60">
        <TitleCard
          icon={<Ship className="h-5 w-5 text-indigo-500" />}
          title="CREATE VISA SERVICE INVOICE"
          description="Create a standalone visa processing voucher"
        />
      </div>
      <VisaBookingForm loading={loading} employeesList={employeesList} clientsList={clientsList} />
    </div>
  )
}
