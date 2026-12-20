import { useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { useHelpLanguage } from './translate.js';

/** Email and password, nothing else. */
export default function SmallSignUp() {
  const { t } = useHelpLanguage();
  const { register, login } = useAuth();
  const [existing, setExisting] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    let created = false;
    try {
      if (!existing) {
        await register(email, password);
        created = true;
      }
      await login(email, password);
    } catch (err) {
      // The account exists now, so trying again must sign in, not register twice
      if (created) setExisting(true);
      setError(created ? t('Your account was created, but sign in failed: {reason}', { reason: err.message }) : err.message);
      setBusy(false);
    }
  };

  let label = existing ? t('Sign in') : t('Create account');
  if (busy) label = t('Please wait…');

  return (
    <form className="dh-fields" onSubmit={submit}>
      <label>{t('Email')}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} autoComplete="email" required /></label>
      <label>
        {existing ? t('Password') : t('Password (at least 10 characters)')}
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={existing ? undefined : 10}
          autoComplete={existing ? 'current-password' : 'new-password'} required />
      </label>
      <button type="submit" className="dh-button" disabled={busy}>{label}</button>
      <button type="button" className="dh-link" onClick={() => { setExisting(!existing); setError(''); }}>
        {existing ? t('New here? Create an account') : t('I already have an account')}
      </button>
      {error && <p className="dh-error" role="alert">{error}</p>}
    </form>
  );
}
