import { useState, useEffect } from 'react';
import api from '../utils/api';

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function SPBadge({ status }) {
  const map = {
    uploaded: ['badge-green', 'Uploaded'],
    mock_success: ['badge-blue', 'Mock OK'],
    pending: ['badge-amber', 'Pending'],
    failed: ['badge-red', 'Failed'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export default function Admin() {
  const [letters, setLetters] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [resetting, setResetting] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/admin/letters'),
      api.get('/admin/employees')
    ]).then(([l, e]) => {
      setLetters(l.data);
      setEmployees(e.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleExport = () => {
    window.open('/api/admin/letters/export', '_blank');
  };

  const handleReset = async (empId) => {
    if (!window.confirm(`Reset monthly letter count for employee ${empId}? This month's records will be removed.`)) return;
    setResetting(empId);
    try {
      const res = await api.post(`/admin/reset/${empId}`);
      setResetMsg(res.data.message);
      const updated = await api.get('/admin/letters');
      setLetters(updated.data);
      setTimeout(() => setResetMsg(''), 4000);
    } catch { setResetMsg('Reset failed.'); }
    finally { setResetting(''); }
  };

  const filtered = letters.filter(l => {
    const q = search.toLowerCase();
    return !q || l.emp_id.includes(q) || l.employee_name?.toLowerCase().includes(q)
      || l.customer_name.toLowerCase().includes(q) || l.vehicle_model.toLowerCase().includes(q);
  });

  // Stats
  const totalThisMonth = (() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    return letters.filter(l => l.issued_date?.startsWith(key)).length;
  })();
  const spFailed = letters.filter(l => l.sharepoint_status === 'failed').length;
  const spUploaded = letters.filter(l => ['uploaded','mock_success'].includes(l.sharepoint_status)).length;

  return (
    <div className="container fade-in" style={{ padding: '2rem 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 600 }}>Admin Dashboard</h2>
          <p style={{ fontSize: 13, color: '#888', marginTop: 3 }}>All employee letter requests</p>
        </div>
        <button className="btn-secondary" onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 2v7M4 6l3 3 3-3M1 10.5v1A1.5 1.5 0 002.5 13h9A1.5 1.5 0 0013 11.5v-1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Export CSV
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: '1.5rem' }}>
        {[
          ['Total employees', employees.length, '#0055A4', '#E6F1FB'],
          ['Total letters', letters.length, '#185FA5', '#EEF4FC'],
          ['This month', totalThisMonth, '#3B6D11', '#EAF3DE'],
          ['SP failed', spFailed, spFailed > 0 ? '#A32D2D' : '#3B6D11', spFailed > 0 ? '#FCEBEB' : '#EAF3DE'],
        ].map(([label, val, color, bg]) => (
          <div key={label} className="card" style={{ padding: '16px 18px' }}>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color }}>{val}</div>
          </div>
        ))}
      </div>

      {resetMsg && (
        <div style={{
          background: '#EAF3DE', border: '1px solid #C0DD97', borderRadius: 8,
          padding: '10px 16px', marginBottom: '1rem', fontSize: 13, color: '#27500A'
        }}>{resetMsg}</div>
      )}

      {/* Employees table */}
      <div className="card" style={{ marginBottom: '1.5rem', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #E0E0E0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600 }}>Employees</h3>
          <span style={{ fontSize: 12, color: '#888' }}>{employees.length} total</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F5F7FA', borderBottom: '1px solid #E0E0E0' }}>
                {['Emp ID', 'Name', 'Department', 'Joined', 'Role', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 11, color: '#888', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, i) => (
                <tr key={emp.emp_id} style={{ borderBottom: i < employees.length-1 ? '1px solid #F0F0F0' : 'none', background: i%2===0?'#fff':'#FAFAFA' }}>
                  <td style={{ padding: '10px 16px', fontFamily: 'monospace', color: '#444' }}>{emp.emp_id}</td>
                  <td style={{ padding: '10px 16px', fontWeight: 500 }}>{emp.name}</td>
                  <td style={{ padding: '10px 16px', color: '#666' }}>{emp.department}</td>
                  <td style={{ padding: '10px 16px', color: '#666' }}>{formatDate(emp.joining_date)}</td>
                  <td style={{ padding: '10px 16px' }}>
                    <span className={`badge ${emp.role === 'admin' ? 'badge-blue' : 'badge-gray'}`}>{emp.role}</span>
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <button
                      onClick={() => handleReset(emp.emp_id)}
                      disabled={resetting === emp.emp_id}
                      style={{
                        fontSize: 12, padding: '4px 10px', borderRadius: 6,
                        background: 'none', border: '1px solid #E0E0E0',
                        color: '#666', cursor: 'pointer'
                      }}
                    >
                      {resetting === emp.emp_id ? 'Resetting…' : 'Reset month'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Letters table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #E0E0E0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, flexShrink: 0 }}>All Letter Requests</h3>
          <input
            placeholder="Search by employee, customer, vehicle…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: 280, fontSize: 13, padding: '6px 10px' }}
          />
          <span style={{ fontSize: 12, color: '#888', marginLeft: 'auto' }}>{filtered.length} records</span>
        </div>

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <span className="spinner spinner-blue" style={{ width: 24, height: 24 }} />
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#aaa', fontSize: 13 }}>
            {search ? 'No results match your search.' : 'No letter requests yet.'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#F5F7FA', borderBottom: '1px solid #E0E0E0' }}>
                  {['Employee', 'Customer', 'Vehicle', 'Method', 'Dealer City', 'Issued', 'Expires', 'Status', 'SharePoint'].map(h => (
                    <th key={h} style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, color: '#888', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((l, i) => {
                  const isActive = new Date(l.expiry_date) >= new Date();
                  return (
                    <tr key={l.id} style={{ borderBottom: i < filtered.length-1 ? '1px solid #F0F0F0' : 'none', background: i%2===0?'#fff':'#FAFAFA' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 500 }}>{l.employee_name || l.emp_id}</div>
                        <div style={{ fontSize: 11, color: '#aaa' }}>{l.emp_id}</div>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#444' }}>{l.customer_name}<br/><span style={{fontSize:11,color:'#aaa'}}>{l.relationship}</span></td>
                      <td style={{ padding: '10px 14px', color: '#444' }}>{l.vehicle_model}</td>
                      <td style={{ padding: '10px 14px', color: '#666' }}>{l.purchase_method}</td>
                      <td style={{ padding: '10px 14px', color: '#666' }}>{l.dealer_city}</td>
                      <td style={{ padding: '10px 14px', color: '#666', whiteSpace: 'nowrap' }}>{formatDate(l.issued_date)}</td>
                      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', color: isActive ? '#3B6D11' : '#999' }}>{formatDate(l.expiry_date)}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span className={`badge ${isActive ? 'badge-green' : 'badge-gray'}`}>{isActive ? 'Active' : 'Expired'}</span>
                      </td>
                      <td style={{ padding: '10px 14px' }}><SPBadge status={l.sharepoint_status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
