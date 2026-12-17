import axios from 'axios'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { paths } from './paths'
import { Suspense, lazy } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import ErrorBoundaryFallback from '../components/common/errors/ErrorBoundaryFallback'
import Clients from '../pages/Clients'
import { useCurrentUser } from '../hooks/useAuth'

const App = lazy(() => import('../App'))

const DashboardOverview = lazy(() => import('../pages/DashboardOverview'))
const AiConsultant = lazy(() => import('../pages/AiConsultant'))
const AirTicketInvoice = lazy(() => import('../pages/AirTicketInvoice'))
const Employees = lazy(() => import('../pages/Employees'))
const HotelVisaInvoice = lazy(() => import('../pages/HotelVisaInvoice'))
const HotelInvoice = lazy(() => import('../pages/HotelInvoice'))
const VisaInvoice = lazy(() => import('../pages/VisaInvoice'))
const InvoiceLedger = lazy(() => import('../pages/InvoiceLedger'))
const IurImports = lazy(() => import('../pages/IurImports'))
const NonCommissionInvoice = lazy(() => import('../pages/NonCommissionInvoice'))
const ReissueInvoice = lazy(() => import('../pages/ReissueInvoice'))
const SalesReport = lazy(() => import('../pages/SalesReport'))
const TourPackageInvoice = lazy(() => import('../pages/TourPackageInvoice'))
const Login = lazy(() => import('../pages/Login'))
const Refunds = lazy(() => import('../pages/Refunds'))

function AuthenticatedApp() {
  const { isPending, error } = useCurrentUser()

  if (isPending) {
    return <div className="flex h-screen w-screen items-center justify-center">Loading...</div>
  }
  if (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return <Navigate to={paths.login} replace />
    }
    throw error
  }

  return <App />
}

export const routes: RouteObject[] = [
  {
    path: paths.login,
    element: <Login />,
  },
  {
    element: (
      <Suspense fallback={<div className="flex justify-center items-center h-screen w-screen">Loading...</div>}>
        <ErrorBoundary fallbackRender={ErrorBoundaryFallback}>
          <AuthenticatedApp />
        </ErrorBoundary>
      </Suspense>
    ),
    children: [
      {
        index: true,
        element: <DashboardOverview />,
      },
      {
        path: paths.dashboardAlias,
        element: <DashboardOverview />,
      },
      {
        path: paths.aiConsultant,
        element: <AiConsultant />,
      },
      {
        path: paths.airTicketInvoice,
        element: <AirTicketInvoice />,
      },
      {
        path: paths.employees,
        element: <Employees />,
      },
      {
        path: paths.clients,
        element: <Clients />,
      },
      {
        path: paths.hotelVisaInvoice,
        element: <HotelVisaInvoice />,
      },
      {
        path: paths.hotelInvoice,
        element: <HotelInvoice />,
      },
      {
        path: paths.visaInvoice,
        element: <VisaInvoice />,
      },
      {
        path: paths.invoiceLedger,
        element: <InvoiceLedger />,
      },
      {
        path: paths.iurImports,
        element: <IurImports />,
      },
      {
        path: paths.nonCommissionInvoice,
        element: <NonCommissionInvoice />,
      },
      {
        path: paths.reissueInvoice,
        element: <ReissueInvoice />,
      },
      {
        path: paths.salesReport,
        element: <SalesReport />,
      },
      {
        path: paths.tourPackageInvoice,
        element: <TourPackageInvoice />,
      },
      {
        path: paths.refunds,
        element: <Refunds />,
      },
    ],
  },
]

const router = createBrowserRouter(routes, {
  basename: '/',
})

export default router
