import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { logout(); navigate('/login'); };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';

  return (
    <nav style={{
      background: '#fff', borderBottom: '1px solid #E0E0E0',
      height: 56, display: 'flex', alignItems: 'center',
      position: 'sticky', top: 0, zIndex: 100,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Brand */}
        <Link to="/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 7, background: '#0055A4',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 12, color: '#fff', letterSpacing: '-0.5px'
          }}>BA</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0055A4', lineHeight: 1.2 }}>Bajaj Auto</div>
            <div style={{ fontSize: 11, color: '#999', lineHeight: 1.2 }}>Employee Vehicle Discount</div>
          </div>
        </Link>

        {/* Nav links */}
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <NavLink to="/dashboard" active={location.pathname === '/dashboard'}>Dashboard</NavLink>
            <NavLink to="/history" active={location.pathname === '/history'}>My Letters</NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" active={location.pathname === '/admin'}>Admin</NavLink>
            )}
          </div>
        )}

        {/* User */}
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 30, height: 30, borderRadius: '50%',
              background: '#E6F1FB', color: '#185FA5',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 600
            }}>{initials}</div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1A1A1A', lineHeight: 1.2 }}>{user.name}</div>
              <div style={{ fontSize: 11, color: '#999', lineHeight: 1.2 }}>ID: {user.emp_id}</div>
            </div>
            <button
              onClick={handleLogout}
              style={{
                marginLeft: 8, background: 'none', border: '1px solid #E0E0E0',
                borderRadius: 6, padding: '5px 10px', fontSize: 12,
                color: '#666', cursor: 'pointer'
              }}
            >Sign out</button>
          </div>
        )}
      </div>
    </nav>
  );
}

function NavLink({ to, active, children }) {
  return (
    <Link to={to} style={{
      textDecoration: 'none', fontSize: 13, fontWeight: 500,
      padding: '5px 12px', borderRadius: 6,
      color: active ? '#0055A4' : '#666',
      background: active ? '#E6F1FB' : 'transparent'
    }}>{children}</Link>
  );
}
