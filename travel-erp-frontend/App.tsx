import { useState } from 'react'
import { Outlet, useLocation, useNavigate, matchPath } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import { paths } from './routes/paths'

// Maps a route path to the readable header title for that page
const TAB_TITLES: { path: string; title: string }[] = [
  { path: paths.dashboard, title: 'Welcare Trip Executive Analytics' },
  { path: paths.airTicketInvoice, title: 'Air Ticket Booking Billing' },
  { path: paths.nonCommissionInvoice, title: 'Net-Rate Non-Commission Invoice' },
  { path: paths.reissueInvoice, title: 'Airline Booking Reissue Adjuster' },
  { path: paths.tourPackageInvoice, title: 'Holiday Package Builder' },
  { path: paths.hotelVisaInvoice, title: 'Hotel Bookings & Visa Desk' },
  { path: paths.hotelInvoice, title: 'Standalone Hotel Booking' },
  { path: paths.visaInvoice, title: 'Standalone Visa Service' },
  { path: paths.invoiceLedger, title: 'Financial Ledger Accounts & Receipts' },
  { path: paths.iurImports, title: 'Sabre IUR Import Manager' },
  { path: paths.salesReport, title: 'Welcare Trip Monthly Sales Worksheet' },
  { path: paths.employees, title: 'Employee Directory & ERP Access Roles' },
  { path: paths.aiConsultant, title: 'AI Travel & Medical Intelligence Consultant' },
]

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()

  const handleGlobalSearch = (query: string) => {
    const onLedger = !!matchPath(paths.invoiceLedger, location.pathname)
    const onAiConsultant = !!matchPath(paths.aiConsultant, location.pathname)
    if (query.trim() !== '' && !onLedger && !onAiConsultant) {
      navigate(paths.invoiceLedger)
    }
  }

  // Maps the current route to its readable title
  const getHeaderTitle = () => {
    const match = TAB_TITLES.find((tab) => matchPath({ path: tab.path, end: true }, location.pathname))
    return match ? match.title : 'Welcare Trip ERP Workspace'
  }

  return (
    <div
      id="app-root-layout"
      className="flex h-screen w-screen overflow-hidden font-sans antialiased text-slate-800 bg-slate-100"
    >
      <Sidebar />

      <div id="main-workspace-frame" className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          title={getHeaderTitle()}
          onSearch={handleGlobalSearch}
        />
        <main id="active-viewport" className="flex-1 overflow-hidden flex flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
