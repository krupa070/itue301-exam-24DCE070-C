import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAllAppointments, updateAppointmentStatus } from '../services/api';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '-';
  const isoMatch = String(dateInput).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}/${month}/${year}`;
  }
  return String(dateInput);
}

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const data = await getAllAppointments(token);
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
          setError(err.message || 'Unable to load appointments.');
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

  const handleAdvanceStatus = async (appointmentId, nextStatus) => {
    setError('');
    try {
      const data = await updateAppointmentStatus(appointmentId, nextStatus, token);
      const updated = data.appointment || data;
      setAppointments((prev) =>
        prev.map((appt) =>
          appt._id === appointmentId ? { ...appt, status: updated.status || nextStatus } : appt
        )
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update appointment status.');
    }
  };

  const totalCount = appointments.length;
  const checkedInCount = appointments.filter((a) => a.status === 'checked-in').length;
  const inConsultationCount = appointments.filter((a) => a.status === 'in-consultation').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <section>
      <h1 className="page-title">Doctor Panel</h1>
      <p className="page-subtitle">
        Welcome, {user?.name || user?.email || 'Doctor'}. Manage today&apos;s consultations.
      </p>

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-number">{totalCount}</div>
          <div className="stat-label">Total Appointments</div>
        </div>
        <div className="card stat-card">
          <div className="stat-number">{checkedInCount}</div>
          <div className="stat-label">Checked-in</div>
        </div>
        <div className="card stat-card">
          <div className="stat-number">{inConsultationCount}</div>
          <div className="stat-label">In Consultation</div>
        </div>
        <div className="card stat-card">
          <div className="stat-number">{completedCount}</div>
          <div className="stat-label">Completed</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Appointment Status Updates</h2>

        {error && <div className="alert alert-error">{error}</div>}
        {loading && <p>Loading appointments...</p>}

        {!loading && !error && appointments.length === 0 && (
          <p style={{ color: 'var(--muted)', fontSize: '0.95rem' }}>No appointments booked yet.</p>
        )}

        {!loading && appointments.length > 0 && (
          <div className="appointments-grid">
            {appointments.map((appt) => {
              const nextStatus = NEXT_STATUS[appt.status];
              return (
                <article key={appt._id} className="card appointment-card">
                  <div className="appointment-header">
                    <div>
                      <div className="appointment-no">#{appt.appointmentNo}</div>
                      <h3 className="appointment-doctor">
                        {appt.patientName || appt.patientId?.name || 'Patient'}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                        {appt.doctorName || appt.doctorId?.name || 'Doctor'}
                      </div>
                    </div>
                    <span className="role-pill">{appt.status}</span>
                  </div>

                  <div className="appointment-details">
                    <div>
                      <span className="detail-label">Date</span>
                      <span className="detail-value">{formatDateDDMMYYYY(appt.date)}</span>
                    </div>
                    <div>
                      <span className="detail-label">Time Slot</span>
                      <span className="detail-value">{appt.timeSlot}</span>
                    </div>
                    <div>
                      <span className="detail-label">Visit Type</span>
                      <span className="detail-value" style={{ textTransform: 'capitalize' }}>
                        {appt.visitType}
                      </span>
                    </div>
                    <div>
                      <span className="detail-label">Fee</span>
                      <span className="detail-value">₹{appt.fee}</span>
                    </div>
                  </div>

                  {nextStatus && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleAdvanceStatus(appt._id, nextStatus)}
                    >
                      Mark {nextStatus}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
