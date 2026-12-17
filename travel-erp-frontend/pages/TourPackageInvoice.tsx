import { useState } from 'react'
import { Briefcase } from 'lucide-react'
import TitleCard from '../components/common/TitleCard'
import TourPackageForm from '../components/forms/TourPackageForm'
import { useClients } from '../hooks/useClients'
import { useEmployees } from '../hooks/useEmployees'

export default function TourPackageInvoice() {
  const [subFormTab, setSubFormTab] = useState<
    'passport' | 'ticket' | 'accommodation' | 'visa' | 'billing'
  >('passport')
  const { data: employeesList = [], isLoading: employeesLoading } = useEmployees()
  const { data: clientsList = [], isLoading: clientsLoading } = useClients()
  const isLoading = employeesLoading || clientsLoading

  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   setLoading(true);

  //   const success = await onAddInvoice({
  //     invoiceNo,
  //     clientName,
  //     salesBy,
  //     salesDate,
  //     dueDate,
  //     type: 'Tour Package',
  //     status: 'Paid',
  //     passportInfo: { passportNo, paxName, paxType, nationalId, contactNo, email, dob, dateOfIssue: doi, dateOfExpiry: doe },
  //     ticketInfo: { ticketNo: tktNo, pnr: tktPnr, route: tktRoute, journeyDate: tktJourneyDate, returnDate: tktReturnDate, airline: tktAirline, salePrice: tktSalePrice, costPrice: tktCostPrice, profit: flightProfit, vendor: tktVendor },
  //     accommodation: { hotelName, hotelLocation, roomType, checkIn, checkOut, nights, salePrice: hotelSalePrice, costPrice: hotelCostPrice, profit: hotelProfit, vendor: hotelVendor },
  //     visaInfo: { visaCategory, country: visaCountry, visaType, visaNo, salePrice: visaSalePrice, costPrice: visaCostPrice, profit: visaProfit },
  //     billing: { unitPrice: subTotal / billingQty, costPrice: totalCost / billingQty, billingQty, discount, extraFee, totalCost, totalProfit, subTotal, netTotal, agentCommission },
  //     profit: totalProfit,
  //     clientPrice: netTotal,
  //     purchasePrice: totalCost,
  //     route: tktRoute || 'Packaged Tour',
  //     paxName: paxName || 'Haji Mohammad Selim'
  //   });

  //   setLoading(false);
  //   if (success) {
  //     onNavigateToTab('ledger');
  //   }
  // };

  return (
    <div id="tour-package-container" className="flex-1 p-8 bg-slate-50 overflow-y-auto space-y-6">
      <div
        id="tour-header"
        className="bg-white p-6 rounded-2xl border border-slate-200/60 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <TitleCard
          icon={<Briefcase className="h-5 w-5 text-emerald-500 animate-bounce" />}
          title="CREATE NEW PACKAGED TOUR INVOICE"
          description="Consolidates flights, hotel stays, transport guides, and visas into a single customer billing voucher"
        />
      </div>

      <TourPackageForm
        loading={isLoading}
        clientsList={clientsList}
        employeesList={employeesList}
        subFormTab={subFormTab}
        setSubFormTab={setSubFormTab}
      />
    </div>
  )
}
