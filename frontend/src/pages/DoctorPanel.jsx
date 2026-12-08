import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const formatDDMMYYYY = (rawDate) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(rawDate || ''));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : rawDate;
};

export default function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (role !== 'doctor') {
      navigate('/my-appointments', { replace: true });
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setError('');

      try {
        const [docRes, apptRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/doctors`),
          fetch(`${API_URL}/api/v1/appointments`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (apptRes.status === 403) {
          navigate('/my-appointments', { replace: true });
          return;
        }

        const docData = await docRes.json();
        const apptData = await apptRes.json();

        setDoctors(docData.data || []);
        setAppointments(apptData.data || []);
      } catch {
        setError('Unable to load doctor dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token, role, logout, navigate]);

  const toggleAvailability = async (doctor) => {
    setError('');
    setStatusMessage('');

    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${doctor._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isAvailable: !doctor.isAvailable }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update doctor availability.');
        return;
      }

      setDoctors((prev) => prev.map((d) => (d._id === doctor._id ? data.data : d)));
      setStatusMessage(
        `${data.data.name} marked as ${data.data.isAvailable ? 'Available' : 'Unavailable'} (cache invalidated).`
      );
    } catch {
      setError('Network error updating availability.');
    }
  };

  const advanceAppointmentStatus = async (appt) => {
    const nextStatus = NEXT_STATUS[appt.status];
    if (!nextStatus) return;

    setError('');
    setStatusMessage('');

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${appt._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update appointment status.');
        return;
      }

      setAppointments((prev) => prev.map((item) => (item._id === appt._id ? data.data : item)));
      setStatusMessage(`Appointment ${appt.appointmentNo} moved to '${nextStatus}'.`);
    } catch {
      setError('Network error updating appointment status.');
    }
  };

  if (loading) {
    return <div className="loading-box">Loading doctor tools...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p>Manage clinic doctor availability and progress patient consultation statuses</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {statusMessage && <div className="alert alert-success">{statusMessage}</div>}

      <section className="card panel-section">
        <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Doctor Availability Controls</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Specialization</th>
                <th>Fee</th>
                <th>Availability</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doc) => (
                <tr key={doc._id}>
                  <td>{doc.name}</td>
                  <td>{doc.specialization}</td>
                  <td>₹{doc.consultationFee}</td>
                  <td>
                    <span className={doc.isAvailable ? 'badge badge-green' : 'badge badge-grey'}>
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => toggleAvailability(doc)}
                    >
                      Set {doc.isAvailable ? 'Unavailable' : 'Available'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card panel-section">
        <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Clinic Appointments Queue</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Appt No</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date & Slot</th>
                <th>Visit</th>
                <th>Status</th>
                <th>Next Step</th>
              </tr>
            </thead>
            <tbody>
              {appointments.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--muted)' }}>
                    No appointments scheduled yet.
                  </td>
                </tr>
              ) : (
                appointments.map((appt) => {
                  const next = NEXT_STATUS[appt.status];
                  return (
                    <tr key={appt._id}>
                      <td>
                        <code>{appt.appointmentNo}</code>
                      </td>
                      <td>{appt.patientId?.name || 'Patient'}</td>
                      <td>{appt.doctorId?.name || 'Doctor'}</td>
                      <td>
                        {formatDDMMYYYY(appt.date)} • {appt.timeSlot}
                      </td>
                      <td className="capitalize">{appt.visitType}</td>
                      <td>{appt.status}</td>
                      <td>
                        {next ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => advanceAppointmentStatus(appt)}
                          >
                            Mark {next}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                            No further action
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
