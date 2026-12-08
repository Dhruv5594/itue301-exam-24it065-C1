import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const getTodayInputValue = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayInputValue());
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedInfo, setBookedInfo] = useState(null);

  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Failed to load doctors.');
          return;
        }
        const list = data.data || [];
        setDoctors(list);
        const firstAvailable = list.find((doc) => doc.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch {
        setError('Unable to load doctors list. Please check your connection.');
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, []);

  // Calculated during render rather than stored in a separate fee state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedInfo(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not book appointment.');
        return;
      }

      setBookedInfo(data.data);
    } catch {
      setError('Network error while booking appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p>Select a doctor, date, time slot, and visit mode (20% discount on Video visits)</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {bookedInfo && (
        <div className="alert alert-success">
          <strong>Appointment Confirmed!</strong> Reference Number:{' '}
          <code>{bookedInfo.appointmentNo}</code> — {bookedInfo.doctorId?.name} on{' '}
          {String(bookedInfo.date).slice(0, 10)} at {bookedInfo.timeSlot} (Fee: ₹{bookedInfo.fee})
        </div>
      )}

      <div className="book-layout">
        <section>
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Available Clinic Doctors</h2>
          {loadingDoctors ? (
            <div className="loading-box">Loading doctors...</div>
          ) : (
            <div className="doctor-grid">
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  className={`doctor-card ${doctorId === doc._id ? 'selected' : ''} ${
                    !doc.isAvailable ? 'unavailable' : ''
                  }`}
                  onClick={() => setDoctorId(doc._id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setDoctorId(doc._id);
                  }}
                >
                  <h3>{doc.name}</h3>
                  <div className="doctor-spec">{doc.specialization}</div>
                  <div className="doctor-footer">
                    <span>
                      In-person: <strong>₹{doc.consultationFee}</strong>
                      <br />
                      Video: <strong>₹{Math.round(doc.consultationFee * 0.8)}</strong>
                    </span>
                    <span className={doc.isAvailable ? 'badge badge-green' : 'badge badge-grey'}>
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Appointment Details</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="doctorSelect">Doctor</label>
              <select
                id="doctorSelect"
                className="form-control"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Select a doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} ({doc.specialization}) — ₹{doc.consultationFee}
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="apptDate">Date</label>
              <input
                id="apptDate"
                type="date"
                className="form-control"
                min={getTodayInputValue()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="timeSlot">Time Slot</label>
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
              <label>Visit Type</label>
              <div className="radio-row">
                <label className="radio-option">
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>In-Person</span>
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>Video (20% off)</span>
                </label>
              </div>
            </div>

            <div className="fee-summary">
              <span>Payable fee:</span>
              <span className="fee-amount">₹{payableFee}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
