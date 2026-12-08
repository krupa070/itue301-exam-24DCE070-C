import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  createAdmin,
  createDoctor,
  getAllAppointments,
  getDoctors,
  toggleDoctorAvailability,
} from '../services/api';

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '-';
  const isoMatch = String(dateInput).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}/${month}/${year}`;
  }
  return String(dateInput);
}

export default function AdminPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Add Doctor form state
  const [docForm, setDocForm] = useState({
    name: '',
    specialization: '',
    consultationFee: '',
    email: '',
    phone: '',
    password: '',
  });
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);

  // Add Admin form state
  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadAdminData() {
      setLoading(true);
      setError('');
      try {
        const [docData, apptData] = await Promise.all([
          getDoctors(token),
          getAllAppointments(token),
        ]);
        if (!ignore) {
          setDoctors(Array.isArray(docData) ? docData : docData.doctors || []);
          setAppointments(Array.isArray(apptData) ? apptData : apptData.appointments || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setError(err.message || 'Unable to load admin dashboard data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadAdminData();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    setSuccessMsg('');
    try {
      const data = await toggleDoctorAvailability(doctorId, token);
      const updated = data.doctor || data;
      setDoctors((prev) =>
        prev.map((doc) =>
          doc._id === doctorId ? { ...doc, isAvailable: updated.isAvailable } : doc
        )
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update doctor availability.');
    }
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsAddingDoctor(true);
    try {
      const data = await createDoctor(docForm, token);
      const newDoc = data.doctor;
      if (newDoc) {
        setDoctors((prev) => [...prev, newDoc]);
      }
      setSuccessMsg(`Doctor "${docForm.name}" added! Login email: ${docForm.email}`);
      setDocForm({
        name: '',
        specialization: '',
        consultationFee: '',
        email: '',
        phone: '',
        password: '',
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to add doctor.');
    } finally {
      setIsAddingDoctor(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsAddingAdmin(true);
    try {
      await createAdmin(adminForm, token);
      setSuccessMsg(`Admin "${adminForm.name}" (${adminForm.email}) created!`);
      setAdminForm({ name: '', email: '', phone: '', password: '' });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to create admin.');
    } finally {
      setIsAddingAdmin(false);
    }
  };

  const availableDoctorsCount = doctors.filter((d) => d.isAvailable).length;

  return (
    <section>
      <h1 className="page-title">Admin Panel</h1>
      <p className="page-subtitle">
        Welcome, {user?.name || user?.email || 'Admin'}. Manage doctors, admins, and all clinic
        appointments.
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {loading && <p>Loading clinic overview...</p>}

      {!loading && (
        <>
          <div className="stats-grid">
            <div className="card stat-card">
              <div className="stat-number">{doctors.length}</div>
              <div className="stat-label">Total Doctors</div>
            </div>
            <div className="card stat-card">
              <div className="stat-number">{availableDoctorsCount}</div>
              <div className="stat-label">Available Doctors</div>
            </div>
            <div className="card stat-card">
              <div className="stat-number">{appointments.length}</div>
              <div className="stat-label">Total Appointments</div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <form className="card" onSubmit={handleCreateDoctor}>
              <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Add New Doctor</h2>

              <div className="form-group">
                <label className="form-label">Doctor Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={docForm.name}
                  onChange={(e) => setDocForm({ ...docForm, name: e.target.value })}
                  placeholder="Dr. Neha Patel"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Specialization</label>
                <input
                  type="text"
                  className="form-control"
                  value={docForm.specialization}
                  onChange={(e) => setDocForm({ ...docForm, specialization: e.target.value })}
                  placeholder="Neurology"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Consultation Fee (₹100 – ₹5000)</label>
                <input
                  type="number"
                  min="100"
                  max="5000"
                  className="form-control"
                  value={docForm.consultationFee}
                  onChange={(e) => setDocForm({ ...docForm, consultationFee: e.target.value })}
                  placeholder="700"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Login Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={docForm.email}
                  onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
                  placeholder="neha@medislot.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone (10 digits)</label>
                <input
                  type="tel"
                  pattern="[0-9]{10}"
                  className="form-control"
                  value={docForm.phone}
                  onChange={(e) => setDocForm({ ...docForm, phone: e.target.value })}
                  placeholder="9876543214"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password (min 6 chars)</label>
                <input
                  type="password"
                  minLength="6"
                  className="form-control"
                  value={docForm.password}
                  onChange={(e) => setDocForm({ ...docForm, password: e.target.value })}
                  placeholder="Doctor@123"
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={isAddingDoctor}>
                {isAddingDoctor ? 'Adding Doctor...' : 'Add Doctor'}
              </button>
            </form>

            <form className="card" onSubmit={handleCreateAdmin}>
              <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Add New Admin</h2>

              <div className="form-group">
                <label className="form-label">Admin Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                  placeholder="Second Admin"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Login Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                  placeholder="admin2@medislot.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone (10 digits)</label>
                <input
                  type="tel"
                  pattern="[0-9]{10}"
                  className="form-control"
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                  placeholder="9876543215"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password (min 6 chars)</label>
                <input
                  type="password"
                  minLength="6"
                  className="form-control"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                  placeholder="Admin@123"
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={isAddingAdmin}>
                {isAddingAdmin ? 'Creating Admin...' : 'Add Admin'}
              </button>
            </form>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Doctors</h2>
            <div className="appointments-grid">
              {doctors.map((doc) => (
                <article key={doc._id} className="card appointment-card">
                  <div className="appointment-header">
                    <div>
                      <h3 className="appointment-doctor">{doc.name}</h3>
                      <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                        {doc.specialization} — ₹{doc.consultationFee}
                      </div>
                    </div>
                    <span className="role-pill">
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${doc.isAvailable ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                  </button>
                </article>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>All Appointments</h2>
            {appointments.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: '0.95rem' }}>
                No appointments booked yet.
              </p>
            ) : (
              <div className="appointments-grid">
                {appointments.map((appt) => (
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
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
