import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerUser } from '../services/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('patient');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (token) {
    const destination = role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/book';
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'register') {
      if (!name.trim() || !email.trim() || !password.trim() || !phone.trim()) {
        setError('Please fill in all registration fields.');
        return;
      }

      setIsSubmitting(true);
      try {
        await registerUser({ name, email, password, phone });
        setSuccessMsg('Registration successful! You can now sign in.');
        setMode('login');
        setPassword('');
      } catch (err) {
        setError(err.message || 'Registration failed.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await loginUser({ email, password, role: selectedRole });

      const authPayload = {
        user: data.user || { email },
        token: data.token,
        role: data.role || data.user?.role || selectedRole,
      };

      login(authPayload);
      const destination =
        authPayload.role === 'doctor'
          ? '/doctor'
          : authPayload.role === 'admin'
            ? '/admin'
            : '/book';
      navigate(destination);
    } catch (err) {
      setError(err.message || 'Unable to connect to the authentication service.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = (demoRole) => {
    const demoUser =
      demoRole === 'doctor'
        ? { id: 'doc-1', name: 'Dr. Ananya Sharma', email: 'ananya@medislot.com' }
        : { id: 'pat-1', name: 'Rohan Verma', email: 'rohan@medislot.com' };

    login({
      user: demoUser,
      token: `demo-${demoRole}-token`,
      role: demoRole,
    });

    navigate(demoRole === 'doctor' ? '/doctor' : '/book');
  };

  return (
    <section className="card form-card">
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button
          type="button"
          className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setMode('login');
            setError('');
            setSuccessMsg('');
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setMode('register');
            setError('');
            setSuccessMsg('');
          }}
        >
          Register (Patient)
        </button>
      </div>

      <h1 className="page-title">
        {mode === 'login' ? 'Sign In to MediSlot' : 'Patient Registration'}
      </h1>
      <p className="page-subtitle">
        {mode === 'login'
          ? 'Book and manage your clinic appointments.'
          : 'Create a patient account to book appointments.'}
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rohan Verma"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone" className="form-label">
                Phone (10 digits)
              </label>
              <input
                id="phone"
                type="tel"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                pattern="[0-9]{10}"
                required
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label htmlFor="email" className="form-label">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />
        </div>

        {mode === 'login' && (
          <div className="form-group">
            <label htmlFor="role" className="form-label">
              Role
            </label>
            <select
              id="role"
              className="form-control"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
            >
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
          {isSubmitting
            ? mode === 'login'
              ? 'Signing in...'
              : 'Registering...'
            : mode === 'login'
              ? 'Sign In'
              : 'Register'}
        </button>
      </form>

      <div className="demo-divider">Or test locally without backend</div>
      <div className="demo-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleDemoLogin('patient')}
        >
          Demo Patient Login
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleDemoLogin('doctor')}
        >
          Demo Doctor Login
        </button>
      </div>
    </section>
  );
}
