import HotelAndVisaForm from './HotelAndVisaForm'

interface HotelBookingFormProps {
  loading: boolean
  employeesList: { id: number; name: string }[]
  clientsList: { id: number; name: string }[]
}

export default function HotelBookingForm(props: HotelBookingFormProps) {
  return <HotelAndVisaForm {...props} bookingType="Hotel" />
}
