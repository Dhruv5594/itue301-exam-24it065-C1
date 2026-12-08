import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/book', { replace: true });
    }
  }, [token, role, navigate]);

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Authentication failed.');
        return;
      }

      login(data.user, data.token);
      navigate(data.user.role === 'doctor' ? '/doctor' : '/book', { replace: true });
    } catch {
      setError('Unable to reach server. Please ensure the backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'login') {
      await performLogin(email, password);
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Authentication failed.');
        return;
      }

      login(data.user, data.token);
      navigate(data.user.role === 'doctor' ? '/doctor' : '/book', { replace: true });
    } catch {
      setError('Unable to reach server. Please ensure the backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const demoLogin = async (demoEmail, demoPassword) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    await performLogin(demoEmail, demoPassword);
  };

  return (
    <div className="auth-wrapper">
      <div className="page-header" style={{ textAlign: 'center' }}>
        <h1>MediSlot Clinic Portal</h1>
        <p>Book in-person or video consultations in seconds</p>
      </div>

      <div className="card">
        <div className="tab-row">
          <button
            type="button"
            className={mode === 'login' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dhruv Patel"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="phone">Phone (10 digits)</label>
              <input
                id="phone"
                type="tel"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                pattern="[0-9]{10}"
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Login to MediSlot'
              : 'Create Patient Account'}
          </button>
        </form>

        <div className="demo-box">
          <strong>One-Click Demo Login (Seeded Accounts):</strong>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={submitting}
              onClick={() => demoLogin('patient@medislot.com', 'Patient@123')}
            >
              Demo Patient Login
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={submitting}
              onClick={() => demoLogin('doctor@medislot.com', 'Doctor@123')}
            >
              Demo Doctor Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
