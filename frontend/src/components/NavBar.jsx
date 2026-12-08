import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/book') : '/'} className="brand">
          <span className="brand-mark">+</span>
          <span>MediSlot</span>
        </Link>

        {token ? (
          <nav className="nav-links">
            <Link to="/book" className={isActive('/book')}>
              Book Appointment
            </Link>
            <Link to="/my-appointments" className={isActive('/my-appointments')}>
              My Appointments
            </Link>
            {role === 'doctor' && (
              <Link to="/doctor" className={isActive('/doctor')}>
                Doctor Panel
              </Link>
            )}
          </nav>
        ) : (
          <nav className="nav-links">
            <Link to="/" className={isActive('/')}>
              Sign In
            </Link>
          </nav>
        )}

        <div className="nav-user">
          {token && user ? (
            <>
              <span className="user-pill">
                {user.name} <span className="role-chip">{role}</span>
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <span className="clinic-tag">Clinic Portal</span>
          )}
        </div>
      </div>
    </header>
  );
}
