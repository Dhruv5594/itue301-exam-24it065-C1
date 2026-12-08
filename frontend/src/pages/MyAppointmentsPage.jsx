import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    const fetchMyAppointments = async () => {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/api/v1/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!res.ok) {
          setError('Unable to load your appointments. Please try again.');
          return;
        }

        const data = await res.json();
        setAppointments(data.data || []);
      } catch {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchMyAppointments();
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((appt) => appt.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setActionError(data.message || 'Unable to cancel appointment.');
        return;
      }

      // Update state directly from API response without full re-fetch
      const updated = data.data;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch {
      setActionError('Network error while cancelling appointment.');
    }
  };

  // Client-side filtering on the already-fetched appointments array
  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus = statusFilter === 'All' || appt.status === statusFilter;
    const matchesVisitType = visitTypeFilter === 'All' || appt.visitType === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  return (
    <div>
      <div className="page-header">
        <h1>My Appointments</h1>
        <p>View, filter, and manage your clinic bookings</p>
      </div>

      <div className="filters-bar">
        <div className="filter-item">
          <label htmlFor="statusFilter">Filter by Status</label>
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

        <div className="filter-item">
          <label htmlFor="visitTypeFilter">Filter by Visit Type</label>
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

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading ? (
        <div className="loading-box">Loading your appointments...</div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : filteredAppointments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--muted)' }}>
          No appointments match the selected filters.
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
