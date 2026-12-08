import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookAppointment, getDoctors } from '../services/api';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [doctor, setDoctor] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [isBooking, setIsBooking] = useState(false);
  const [bookingMessage, setBookingMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let ignore = false;

    async function fetchDoctorsList() {
      setIsLoadingDoctors(true);
      setFetchError('');
      try {
        const data = await getDoctors(token);
        const list = Array.isArray(data) ? data : data.doctors || data.data || [];

        if (!ignore) {
          setDoctors(list);
          if (list.length > 0) {
            setDoctor(String(list[0]._id || list[0].id));
          }
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setFetchError(err.message || 'Could not fetch doctors.');
        }
      } finally {
        if (!ignore) {
          setIsLoadingDoctors(false);
        }
      }
    }

    fetchDoctorsList();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  // Calculate payable fee directly during render (never stored in state)
  const selectedDoctor = doctors.find((d) => String(d._id || d.id) === String(doctor));
  const consultationFee = selectedDoctor ? Number(selectedDoctor.consultationFee || 0) : 0;
  const payableFee =
    visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBookingMessage({ type: '', text: '' });

    if (!doctor || !date || !timeSlot || !visitType) {
      setBookingMessage({ type: 'error', text: 'Please fill in all booking details.' });
      return;
    }

    setIsBooking(true);
    try {
      const data = await bookAppointment(
        {
          doctorId: doctor,
          date,
          timeSlot,
          visitType,
        },
        token
      );

      const created = data.appointment || data.data || data;
      const appointmentNo = created.appointmentNo || data.appointmentNo;

      setBookingMessage({
        type: 'success',
        text: appointmentNo
          ? `Appointment booked successfully! Appointment No: ${appointmentNo}`
          : 'Appointment booked successfully!',
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setBookingMessage({
        type: 'error',
        text: err.message || 'Unable to submit booking.',
      });
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <section className="card form-card">
      <h1 className="page-title">Book an Appointment</h1>
      <p className="page-subtitle">Choose your doctor, preferred slot, and visit type.</p>

      {isLoadingDoctors && <p>Loading doctors and consultation fees...</p>}
      {fetchError && <div className="alert alert-error">{fetchError}</div>}

      {bookingMessage.text && (
        <div
          className={`alert ${
            bookingMessage.type === 'success' ? 'alert-success' : 'alert-error'
          }`}
        >
          {bookingMessage.text}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="doctor" className="form-label">
            Doctor
          </label>
          <select
            id="doctor"
            className="form-control"
            value={doctor}
            onChange={(e) => setDoctor(e.target.value)}
            disabled={isLoadingDoctors || doctors.length === 0}
            required
          >
            {doctors.length === 0 ? (
              <option value="">No doctors available</option>
            ) : (
              doctors.map((doc) => {
                const docId = String(doc._id || doc.id);
                return (
                  <option key={docId} value={docId}>
                    {doc.name} {doc.specialization ? `(${doc.specialization})` : ''} — ₹
                    {doc.consultationFee}
                  </option>
                );
              })
            )}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="date" className="form-label">
            Appointment Date
          </label>
          <input
            id="date"
            type="date"
            className="form-control"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="timeSlot" className="form-label">
            Time Slot
          </label>
          <select
            id="timeSlot"
            className="form-control"
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
            required
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <span className="form-label">Visit Type</span>
          <div className="radio-group">
            <label className="radio-option">
              <input
                type="radio"
                name="visitType"
                value="in-person"
                checked={visitType === 'in-person'}
                onChange={(e) => setVisitType(e.target.value)}
              />
              In-person
            </label>
            <label className="radio-option">
              <input
                type="radio"
                name="visitType"
                value="video"
                checked={visitType === 'video'}
                onChange={(e) => setVisitType(e.target.value)}
              />
              Video (20% off)
            </label>
          </div>
        </div>

        <div className="fee-box">Payable fee: ₹{payableFee}</div>

        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={isLoadingDoctors || isBooking || !doctor}
        >
          {isBooking ? 'Booking...' : 'Confirm Appointment'}
        </button>
      </form>
    </section>
  );
}
