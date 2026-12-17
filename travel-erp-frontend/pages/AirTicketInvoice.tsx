import { Plane } from 'lucide-react'
import TitleCard from '../components/common/TitleCard'
import AirTicketInvoiceForm from '../components/forms/AirTicketInvoiceForm'
import { useClients } from '../hooks/useClients'
import { useEmployees } from '../hooks/useEmployees'

export default function AirTicketInvoice() {
  const { data: employeesList = [] } = useEmployees()
  const { data: clientsList = [] } = useClients()

  return (
    <div id="air-ticket-container" className="flex-1 p-8 bg-slate-50 overflow-y-auto space-y-6">
      <div
        id="form-header-panel"
        className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <TitleCard
          icon={<Plane className="h-5 w-5 text-blue-500 animate-bounce" />}
          title="CREATE NEW AIR TICKET INVOICE"
          description="Logs a standard IATA billing, calculates commission & creates client accounts"
        />
      </div>

      <AirTicketInvoiceForm employeesList={employeesList} clientsList={clientsList} />
    </div>
  )
}
