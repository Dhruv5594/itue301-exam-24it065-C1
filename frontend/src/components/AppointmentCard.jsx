const STATUS_COLORS = {
  booked: 'badge badge-blue',
  'checked-in': 'badge badge-teal',
  'in-consultation': 'badge badge-orange',
  completed: 'badge badge-green',
  cancelled: 'badge badge-grey',
};

const formatDateDDMMYYYY = (rawDate) => {
  if (!rawDate) return 'N/A';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(rawDate));
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusClass = STATUS_COLORS[status] || 'badge badge-grey';

  return (
    <article className="appointment-card">
      <div className="appointment-card-header">
        <div>
          <span className="appt-no">{appointmentNo}</span>
          <h3 className="appt-doctor">{doctorName}</h3>
        </div>
        <div className="appt-badges">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className={statusClass}>{status}</span>
        </div>
      </div>

      <div className="appointment-meta">
        <div>
          <span className="meta-label">Date</span>
          <span className="meta-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="meta-label">Time Slot</span>
          <span className="meta-value">{timeSlot}</span>
        </div>
        <div>
          <span className="meta-label">Visit Type</span>
          <span className="meta-value capitalize">{visitType}</span>
        </div>
        <div>
          <span className="meta-label">Fee Paid</span>
          <span className="meta-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && onCancel && (
        <div className="appointment-card-footer">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
