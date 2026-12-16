import { useLocation } from 'react-router-dom';
import { bookingPath } from '../../config/business';

/** On the Epson or HP page, "Book Appointment" opens booking with that centre already chosen. */
export function useBookingTarget() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/epson')) return bookingPath('epson');
  if (pathname.startsWith('/hp')) return bookingPath('hp');
  return '/book-appointment';
}
