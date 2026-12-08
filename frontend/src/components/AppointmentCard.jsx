const STATUS_COLOR_MAP = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8', border: '1px solid #93c5fd' },
  'checked-in': { backgroundColor: '#ccfbf1', color: '#0f766e', border: '1px solid #5eead4' },
  'in-consultation': { backgroundColor: '#ffedd5', color: '#c2410c', border: '1px solid #fdba74' },
  completed: { backgroundColor: '#dcfce7', color: '#15803d', border: '1px solid #86efac' },
  cancelled: { backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' },
};

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '-';

  // Handle YYYY-MM-DD directly to avoid timezone shifts
  const str = String(dateInput).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}/${month}/${year}`;
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return str;
  }

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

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
  const normalizedStatus = String(status || '').toLowerCase();
  const statusStyle = STATUS_COLOR_MAP[normalizedStatus] || STATUS_COLOR_MAP.cancelled;
  const isVideo = String(visitType || '').toLowerCase() === 'video';
  const isBooked = normalizedStatus === 'booked';

  return (
    <article className="card appointment-card">
      <div className="appointment-header">
        <div>
          <div className="appointment-no">#{appointmentNo}</div>
          <h3 className="appointment-doctor">{doctorName}</h3>
        </div>

        <div className="badges-row">
          {isVideo && <span className="badge video-tag">VIDEO</span>}
          <span className="badge" style={statusStyle}>
            {status}
          </span>
        </div>
      </div>

      <div className="appointment-details">
        <div>
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div>
          <span className="detail-label">Visit Type</span>
          <span className="detail-value" style={{ textTransform: 'capitalize' }}>
            {visitType}
          </span>
        </div>
        <div>
          <span className="detail-label">Fee</span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      {isBooked && (
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={() => onCancel && onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </article>
  );
}
