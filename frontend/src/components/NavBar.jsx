import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const isAuthenticated = Boolean(token);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const brandDestination = !isAuthenticated
    ? '/'
    : role === 'doctor'
      ? '/doctor'
      : role === 'admin'
        ? '/admin'
        : '/book';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={brandDestination} className="navbar-brand">
          MediSlot
        </Link>

        <nav className="navbar-links">
          {!isAuthenticated && (
            <Link to="/" className="nav-link">
              Login
            </Link>
          )}

          {isAuthenticated && role === 'patient' && (
            <>
              <Link to="/book" className="nav-link">
                Book Appointment
              </Link>
              <Link to="/my-appointments" className="nav-link">
                My Appointments
              </Link>
            </>
          )}

          {isAuthenticated && role === 'doctor' && (
            <Link to="/doctor" className="nav-link">
              Doctor Panel
            </Link>
          )}

          {isAuthenticated && role === 'admin' && (
            <Link to="/admin" className="nav-link">
              Admin Panel
            </Link>
          )}

          {isAuthenticated && (
            <div className="nav-user">
              <span>{user?.name || user?.email || 'User'}</span>
              {role && <span className="role-pill">{role}</span>}
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
