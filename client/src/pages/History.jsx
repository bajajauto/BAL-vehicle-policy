import { useState, useEffect } from 'react';
import api from '../utils/api';

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function SPStatusBadge({ status }) {
  const map = {
    uploaded: ['badge-green', 'Uploaded to SharePoint'],
    mock_success: ['badge-blue', 'Mock uploaded'],
    pending: ['badge-amber', 'Upload pending'],
    failed: ['badge-red', 'Upload failed'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export default function History() {
  const [letters, setLetters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/letters/history')
      .then(r => setLetters(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container fade-in" style={{ padding: '2rem 24px' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>My Letters</h2>
        <p style={{ fontSize: 13, color: '#888', marginTop: 3 }}>Download history and SharePoint upload status</p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#aaa' }}>
          <span className="spinner spinner-blue" style={{ width: 24, height: 24 }} />
        </div>
      ) : letters.length === 0 ? (
        <div className="card" style={{ padding: '4rem', textAlign: 'center', color: '#aaa' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📄</div>
          <div style={{ fontSize: 15, fontWeight: 500 }}>No letters yet</div>
          <div style={{ fontSize: 13, marginTop: 6 }}>Generate your first discount letter from the Dashboard</div>
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          {/* Table header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1.5fr 1fr 1.2fr 1fr 1fr 1.4fr',
            padding: '10px 20px',
            background: '#F5F7FA',
            borderBottom: '1px solid #E0E0E0',
            fontSize: 11, fontWeight: 600, color: '#888',
            textTransform: 'uppercase', letterSpacing: '0.04em'
          }}>
            <span>Customer / Vehicle</span>
            <span>Issued</span>
            <span>Expires</span>
            <span>Status</span>
            <span>SharePoint</span>
            <span>Filename</span>
          </div>

          {letters.map((letter, i) => (
            <div key={letter.id} style={{
              display: 'grid',
              gridTemplateColumns: '1.5fr 1fr 1.2fr 1fr 1fr 1.4fr',
              padding: '14px 20px',
              borderBottom: i < letters.length - 1 ? '1px solid #F0F0F0' : 'none',
              alignItems: 'center',
              fontSize: 13,
              background: i % 2 === 0 ? '#fff' : '#FAFAFA'
            }}>
              <div>
                <div style={{ fontWeight: 500, color: '#1A1A1A' }}>{letter.customer_name}</div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>
                  {letter.vehicle_model} · {letter.relationship} · {letter.purchase_method}
                </div>
              </div>
              <div style={{ color: '#444' }}>{formatDate(letter.issued_date)}</div>
              <div style={{ color: letter.is_active ? '#3B6D11' : '#999' }}>
                {formatDate(letter.expiry_date)}
              </div>
              <div>
                <span className={`badge ${letter.is_active ? 'badge-green' : 'badge-gray'}`}>
                  {letter.is_active ? 'Active' : 'Expired'}
                </span>
              </div>
              <div><SPStatusBadge status={letter.sharepoint_status} /></div>
              <div style={{ fontSize: 11, color: '#aaa', wordBreak: 'break-all' }}>
                {letter.pdf_filename}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
