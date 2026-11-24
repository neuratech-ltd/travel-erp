import HotelAndVisaForm from './HotelAndVisaForm'

interface VisaBookingFormProps {
  loading: boolean
  employeesList: { id: number; name: string }[]
  clientsList: { id: number; name: string }[]
}

export default function VisaBookingForm(props: VisaBookingFormProps) {
  return <HotelAndVisaForm {...props} bookingType="Visa" />
}
