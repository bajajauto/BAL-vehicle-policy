import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [emp_id, setEmpId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(emp_id.trim(), password);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #f0f7ff 0%, #f9f9f9 100%)',
      padding: '2rem'
    }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: 420 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: 52, height: 52, borderRadius: 13, background: '#0055A4',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 18, color: '#fff', margin: '0 auto 14px',
            boxShadow: '0 4px 14px rgba(0,85,164,0.3)'
          }}>BA</div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: '#1A1A1A', marginBottom: 4 }}>
            Employee Vehicle Portal
          </h1>
          <p style={{ fontSize: 14, color: '#888' }}>Bajaj Auto Limited — Sign in to continue</p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: '#E6F1FB', color: '#185FA5', borderRadius: 20,
            padding: '4px 12px', fontSize: 12, fontWeight: 500, marginBottom: '1.5rem'
          }}>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <circle cx="5" cy="5" r="4" stroke="#185FA5" strokeWidth="1.5"/>
              <path d="M5 3v2l1 1" stroke="#185FA5" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
            Phase 1 — Mock Authentication
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="field">
              <label>Employee ID</label>
              <input
                type="text"
                placeholder="e.g. 118687"
                value={emp_id}
                onChange={e => setEmpId(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div style={{
                background: '#FCEBEB', color: '#A32D2D',
                border: '1px solid #F09595', borderRadius: 7,
                padding: '10px 12px', fontSize: 13
              }}>{error}</div>
            )}

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', marginTop: 4, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              disabled={loading}
            >
              {loading ? <span className="spinner" /> : null}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {/* Mock credentials hint */}
          <div style={{
            marginTop: '1.25rem', padding: '12px 14px',
            background: '#FAEEDA', borderRadius: 8,
            fontSize: 12, color: '#633806', lineHeight: 1.7
          }}>
            <strong>Demo credentials:</strong><br />
            Employee: <code>118687</code> / <code>password123</code><br />
            Admin: <code>100001</code> / <code>admin123</code>
          </div>
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: '#aaa', marginTop: '1.5rem' }}>
          For issues, contact Bajaj Auto Helpdesk · +91-7219821111
        </p>
      </div>
    </div>
  );
}
