import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../utils/api';

const VEHICLE_MODELS = [
  'Pulsar NS200', 'Pulsar RS200', 'Pulsar N150', 'Pulsar N160',
  'Dominar 400', 'Dominar 250', 'Avenger Street 160', 'Avenger Cruise 220',
  'CT100', 'CT110', 'Platina 100', 'Platina 110 H-Gear',
  'Boxer 150', 'Chetak (EV)', 'KTM Duke 125', 'KTM Duke 200'
];

const RELATIONSHIPS = ['Self', 'Spouse', 'Parent', 'Sibling', 'Child'];

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Dashboard() {
  const { user } = useAuth();
  const [eligibility, setEligibility] = useState(null);
  const [form, setForm] = useState({
    customer_name: '', relationship: '', vehicle_model: '',
    purchase_method: '', dealer_city: ''
  });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    api.get('/letters/eligibility').then(r => setEligibility(r.data)).catch(() => {});
  }, [success]);

  const validate = () => {
    const e = {};
    if (!form.customer_name.trim()) e.customer_name = 'Required';
    if (!form.relationship) e.relationship = 'Required';
    if (!form.vehicle_model) e.vehicle_model = 'Required';
    if (!form.purchase_method) e.purchase_method = 'Required';
    if (!form.dealer_city.trim()) e.dealer_city = 'Required';
    if (!consent) e.consent = 'You must accept the consent to proceed';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleGenerate = async () => {
    if (!validate()) return;
    setLoading(true);
    setApiError('');
    try {
      const res = await api.post('/letters/generate', form, { responseType: 'blob' });
      // Trigger browser download
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      const cd = res.headers['content-disposition'] || '';
      const match = cd.match(/filename="(.+)"/);
      a.download = match ? match[1] : 'discount_letter.pdf';
      a.click();
      URL.revokeObjectURL(url);
      setSuccess(true);
      setForm({ customer_name: '', relationship: '', vehicle_model: '', purchase_method: '', dealer_city: '' });
      setConsent(false);
    } catch (err) {
      if (err.response?.data instanceof Blob) {
        const text = await err.response.data.text();
        try { setApiError(JSON.parse(text).error); } catch { setApiError('Failed to generate letter.'); }
      } else {
        setApiError(err.response?.data?.error || 'Failed to generate letter.');
      }
    } finally {
      setLoading(false);
    }
  };

  const joiningDate = user?.joining_date ? formatDate(user.joining_date) : '—';

  return (
    <div className="container fade-in" style={{ padding: '2rem 24px' }}>

      {/* Welcome */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1A1A1A' }}>
          Hello, {user?.name?.split(' ')[0]} 👋
        </h2>
        <p style={{ fontSize: 13, color: '#888', marginTop: 3 }}>
          Employee ID: <strong style={{ color: '#444' }}>{user?.emp_id}</strong>
          &nbsp;·&nbsp; Department: <strong style={{ color: '#444' }}>{user?.department}</strong>
          &nbsp;·&nbsp; Joined: <strong style={{ color: '#444' }}>{joiningDate}</strong>
        </p>
      </div>

      {/* Success banner */}
      {success && (
        <div style={{
          background: '#EAF3DE', border: '1px solid #C0DD97', borderRadius: 10,
          padding: '14px 18px', marginBottom: '1.5rem',
          display: 'flex', alignItems: 'flex-start', gap: 12
        }}>
          <div style={{
            width: 22, height: 22, borderRadius: '50%', background: '#3B6D11',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, marginTop: 1
          }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#27500A' }}>Letter generated successfully!</div>
            <div style={{ fontSize: 13, color: '#3B6D11', marginTop: 2 }}>
              Your PDF has been downloaded and is being pushed to SharePoint. Valid for 30 days — present to dealer before payment.
            </div>
          </div>
          <button onClick={() => setSuccess(false)} style={{ marginLeft: 'auto', background: 'none', color: '#3B6D11', fontSize: 18, padding: 0 }}>×</button>
        </div>
      )}

      {/* Eligibility + Form card */}
      <div className="card" style={{ marginBottom: '1.5rem', overflow: 'hidden' }}>

        {/* Card header */}
        <div style={{
          padding: '1rem 1.5rem', borderBottom: '1px solid #E0E0E0',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#1A1A1A' }}>Employee Vehicle Discount Letter</h3>
            <p style={{ fontSize: 12, color: '#888', marginTop: 2 }}>Bajaj Auto Employee Vehicle Purchase Policy</p>
          </div>
          {eligibility && (
            <span className={`badge ${eligibility.eligible ? 'badge-green' : 'badge-gray'}`}>
              {eligibility.eligible ? 'Eligible this month' : 'Used this month'}
            </span>
          )}
        </div>

        <div style={{ padding: '1.5rem' }}>
          {/* Stats row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: '1.5rem' }}>
            {[
              ['Letters this month', eligibility ? `${eligibility.letters_this_month} / 1` : '—'],
              ['Next letter available', eligibility?.eligible ? 'Now' : (eligibility ? formatDate(eligibility.next_available) : '—')],
              ['Letter validity', '30 days from issue'],
            ].map(([label, val]) => (
              <div key={label} style={{
                background: '#F9F9F9', borderRadius: 8, padding: '12px 14px',
                border: '1px solid #F0F0F0'
              }}>
                <div style={{ fontSize: 11, color: '#999', marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#1A1A1A' }}>{val}</div>
              </div>
            ))}
          </div>

          {/* Cooldown warning */}
          {eligibility && !eligibility.eligible && (
            <div style={{
              background: '#FCEBEB', border: '1px solid #F09595', borderRadius: 8,
              padding: '12px 16px', marginBottom: '1.5rem',
              display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#501313'
            }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#E24B4A', flexShrink: 0 }} />
              You've already downloaded a letter this month. Next available on <strong style={{ marginLeft: 4 }}>{formatDate(eligibility.next_available)}</strong>.
            </div>
          )}

          {/* Form */}
          {eligibility?.eligible !== false && (
            <>
              <h4 style={{ fontSize: 13, fontWeight: 600, color: '#444', marginBottom: '1rem' }}>
                Request a discount letter
              </h4>
              <div style={{ background: '#F9FAFB', borderRadius: 10, padding: '1.25rem', marginBottom: '1rem', border: '1px solid #F0F0F0' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div className="field">
                    <label>Customer name <span style={{ color: '#E24B4A' }}>*</span></label>
                    <input
                      placeholder="As per Aadhaar / ID"
                      value={form.customer_name}
                      onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))}
                    />
                    {errors.customer_name && <span className="error">{errors.customer_name}</span>}
                  </div>
                  <div className="field">
                    <label>Relationship to employee <span style={{ color: '#E24B4A' }}>*</span></label>
                    <select value={form.relationship} onChange={e => setForm(f => ({ ...f, relationship: e.target.value }))}>
                      <option value="">Select…</option>
                      {RELATIONSHIPS.map(r => <option key={r}>{r}</option>)}
                    </select>
                    {errors.relationship && <span className="error">{errors.relationship}</span>}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                  <div className="field">
                    <label>Vehicle model <span style={{ color: '#E24B4A' }}>*</span></label>
                    <select value={form.vehicle_model} onChange={e => setForm(f => ({ ...f, vehicle_model: e.target.value }))}>
                      <option value="">Select…</option>
                      {VEHICLE_MODELS.map(m => <option key={m}>{m}</option>)}
                    </select>
                    {errors.vehicle_model && <span className="error">{errors.vehicle_model}</span>}
                  </div>
                  <div className="field">
                    <label>Purchase method <span style={{ color: '#E24B4A' }}>*</span></label>
                    <select value={form.purchase_method} onChange={e => setForm(f => ({ ...f, purchase_method: e.target.value }))}>
                      <option value="">Select…</option>
                      <option>Cash</option>
                      <option>Loan (BACL)</option>
                    </select>
                    {errors.purchase_method && <span className="error">{errors.purchase_method}</span>}
                  </div>
                  <div className="field">
                    <label>Dealer city <span style={{ color: '#E24B4A' }}>*</span></label>
                    <input
                      placeholder="e.g. Pune"
                      value={form.dealer_city}
                      onChange={e => setForm(f => ({ ...f, dealer_city: e.target.value }))}
                    />
                    {errors.dealer_city && <span className="error">{errors.dealer_city}</span>}
                  </div>
                </div>
              </div>

              {/* Consent */}
              <div style={{
                background: '#FAEEDA', borderRadius: 8, padding: '12px 14px',
                marginBottom: '1.25rem', display: 'flex', gap: 10, alignItems: 'flex-start'
              }}>
                <input
                  type="checkbox"
                  id="consent"
                  checked={consent}
                  onChange={e => setConsent(e.target.checked)}
                  style={{ width: 16, height: 16, marginTop: 2, flexShrink: 0, cursor: 'pointer' }}
                />
                <label htmlFor="consent" style={{ fontSize: 12, color: '#633806', lineHeight: 1.5, cursor: 'pointer' }}>
                  By downloading this letter, I consent to share my mobile number with the Bajaj Auto Sales team
                  for vehicle purchase follow-up, as per the Employee Vehicle Policy.
                  {errors.consent && <span className="error" style={{ display: 'block', marginTop: 4 }}>{errors.consent}</span>}
                </label>
              </div>

              {apiError && (
                <div style={{
                  background: '#FCEBEB', color: '#A32D2D', border: '1px solid #F09595',
                  borderRadius: 7, padding: '10px 12px', fontSize: 13, marginBottom: '1rem'
                }}>{apiError}</div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <button
                  className="btn-primary"
                  onClick={handleGenerate}
                  disabled={loading || !eligibility?.eligible}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 22px' }}
                >
                  {loading ? <span className="spinner" /> : (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 2v8M5 7l3 3 3-3M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                  {loading ? 'Generating PDF…' : 'Generate & download letter'}
                </button>
                <p style={{ fontSize: 12, color: '#999' }}>
                  Letter will also be pushed to CDMS SharePoint automatically.
                </p>
              </div>
            </>
          )}

          {/* Disabled state when not eligible */}
          {eligibility?.eligible === false && (
            <div style={{ textAlign: 'center', padding: '1.5rem 0', color: '#aaa', fontSize: 13 }}>
              Letter generation is locked until next month.
            </div>
          )}
        </div>
      </div>

      {/* Info box */}
      <div className="card" style={{ padding: '1.25rem 1.5rem' }}>
        <h4 style={{ fontSize: 13, fontWeight: 600, color: '#444', marginBottom: '0.75rem' }}>Important guidelines</h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          {[
            'Present the letter to dealer staff before making any payment',
            'Verify the discount is reflected on your CDMS invoice',
            'Letter is valid for 30 days from the date of issue',
            'One letter per calendar month per employee',
            'Only employee and immediate family members are eligible',
            'For loan queries: bharatrahane@bajajautocredit.com'
          ].map((tip, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, fontSize: 12, color: '#666', alignItems: 'flex-start' }}>
              <span style={{ color: '#0055A4', flexShrink: 0, marginTop: 1 }}>→</span>
              {tip}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
