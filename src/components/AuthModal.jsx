import { useState } from 'react';
import Modal from './Modal';
import { useAuth } from '../auth/useAuth';
import './RtiModal.css';

export default function AuthModal({ onClose }) {
  const { register, login } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const switchMode = () => {
    setMode(registering ? 'signin' : 'register');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    let created = false;
    try {
      if (registering) {
        await register(form.email, form.password);
        created = true;
      }
      await login(form.email, form.password);
      onClose();
    } catch (err) {
      if (created) {
        // The account exists now, so the next attempt must be a sign-in
        setMode('signin');
        setError(`Your account was created, but sign in failed: ${err.message}`);
      } else {
        setError(err.message);
      }
      setBusy(false);
    }
  };

  let submitLabel = registering ? 'CREATE ACCOUNT' : 'SIGN IN';
  if (busy) submitLabel = 'PLEASE WAIT...';

  return (
    <Modal isOpen onClose={onClose} title={registering ? 'Create Account' : 'Sign In'}>
      <p className="rti-readonly-info">
        An account is only for tracking your own complaints. This is a demonstration project: do not enter sensitive information.
      </p>

      {error && (
        <div className="rti-error-box" role="alert">
          ⚠ {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="rti-form-group">
          <label className="rti-form-label" htmlFor="auth-email">Email</label>
          <input id="auth-email" type="email" name="email" value={form.email} onChange={handleChange} className="rti-form-input" maxLength={255} autoComplete="email" required />
        </div>

        <div className="rti-form-group">
          <label className="rti-form-label" htmlFor="auth-password">
            {registering ? 'Password (at least 10 characters)' : 'Password'}
          </label>
          <input id="auth-password" type="password" name="password" value={form.password} onChange={handleChange} className="rti-form-input" minLength={registering ? 10 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} required />
        </div>

        <button type="submit" disabled={busy} className="vintage-stamp stamp-blue" style={{ width: '100%', marginTop: '16px', background: 'transparent' }}>
          {submitLabel}
        </button>
      </form>

      <button type="button" onClick={switchMode} disabled={busy} className="ink-bleed-hover" style={{ marginTop: '16px', background: 'none', border: 'none', textDecoration: 'underline', fontFamily: 'Lora', fontSize: '0.9rem' }}>
        {registering ? 'Already have an account? Sign in' : 'New here? Create an account'}
      </button>
    </Modal>
  );
}
