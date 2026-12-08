import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { cancelAppointment, getMyAppointments } from '../services/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let ignore = false;

    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const data = await getMyAppointments(token);
        const list = Array.isArray(data) ? data : data.appointments || data.data || [];
        if (!ignore) {
          setAppointments(list);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setError('');
    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    const appointmentId = target?._id || target?.id;

    if (!appointmentId) {
      setError('Unable to find appointment ID for cancellation.');
      return;
    }

    try {
      const response = await cancelAppointment(appointmentId, token);
      const updated = response.appointment || response.data || response;

      setAppointments((prev) =>
        prev.map((item) =>
          item.appointmentNo === appointmentNo
            ? {
                ...item,
                ...updated,
                status: updated.status || 'cancelled',
              }
            : item
        )
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to cancel appointment.');
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus =
      statusFilter === 'All' ||
      String(appt.status || '').toLowerCase() === statusFilter.toLowerCase();
    const matchesVisitType =
      visitTypeFilter === 'All' ||
      String(appt.visitType || '').toLowerCase() === visitTypeFilter.toLowerCase();
    return matchesStatus && matchesVisitType;
  });

  return (
    <section>
      <h1 className="page-title">My Appointments</h1>
      <p className="page-subtitle">View and manage your scheduled clinic visits.</p>

      <div className="filters-bar card">
        <div className="filter-group">
          <label htmlFor="statusFilter" className="form-label">
            Status
          </label>
          <select
            id="statusFilter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="visitTypeFilter" className="form-label">
            Visit Type
          </label>
          <select
            id="visitTypeFilter"
            className="form-control"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p>Loading appointments...</p>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="card">
          <p>
            {appointments.length === 0
              ? 'You have no appointments yet.'
              : 'No appointments match the selected filters.'}
          </p>
        </div>
      )}

      <div className="appointments-grid">
        {filteredAppointments.map((appt) => (
          <AppointmentCard
            key={appt._id || appt.id || appt.appointmentNo}
            appointmentNo={appt.appointmentNo}
            doctorName={appt.doctorName || appt.doctor?.name || 'Doctor'}
            date={appt.date}
            timeSlot={appt.timeSlot}
            visitType={appt.visitType}
            status={appt.status}
            fee={appt.fee ?? appt.payableFee ?? 0}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </section>
  );
}
