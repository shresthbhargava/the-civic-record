import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { useAuth } from '../auth/useAuth';
import { followUp, rtiText } from './logic';
import CopyBox from './CopyBox';
import IfIgnored from './IfIgnored';
import { outcomeText } from './outcomes';
import SmallSignUp from './SmallSignUp';

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const PATH = '/api/v1/my/complaints';

/** The one part that needs an account: a private list of complaints and when they fall due. */
export default function Tracking({ state, problem, office, limitHours }) {
  const { token, logout } = useAuth();
  const [loaded, setLoaded] = useState({ token: null, list: [] });
  const [body, setBody] = useState(office);
  const [reference, setReference] = useState('');
  const [filedOn, setFiledOn] = useState(today);
  const [problemSeen, setProblemSeen] = useState({ token: null, message: '' });
  const [busy, setBusy] = useState(false);
  // An error, like the list, belongs to the account it happened to
  const error = problemSeen.token === token ? problemSeen.message : '';
  const setError = (message) => setProblemSeen({ token, message });
  // Never show one account's list to the next
  const complaints = loaded.token === token ? loaded.list : [];
  const [outcome, setOutcome] = useState({ state: null, totals: null });
  // Bumped after the user's own change, so the totals line catches up
  const [changes, setChanges] = useState(0);
  const changed = () => setChanges((n) => n + 1);
  const totals = outcome.state === state ? outcome.totals : null;

  const fail = (err) => {
    if (err.status === 401) logout();
    else setError(err.message);
  };

  useEffect(() => {
    if (!token) return undefined;
    let current = true;
    apiFetch(PATH, { token })
      .then((list) => {
        if (current) setLoaded({ token, list });
      })
      .catch((err) => {
        if (current && err.status !== 401) setProblemSeen({ token, message: err.message });
      });
    return () => {
      current = false;
    };
  }, [token]);

  // Totals need no account; a backend that is asleep or down just means no line
  useEffect(() => {
    if (!state) return undefined;
    const controller = new AbortController();
    apiFetch(`/api/v1/outcomes?state=${encodeURIComponent(state)}`, { signal: controller.signal })
      .then((data) => setOutcome({ state, totals: data }))
      .catch(() => {});
    return () => controller.abort();
  }, [state, changes]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const saved = await apiFetch(PATH, {
        method: 'POST',
        token,
        body: { state, problem, body: body.trim(), reference: reference.trim(), filedOn, limitHours },
      });
      setLoaded({ token, list: [saved, ...complaints] });
      setReference('');
      changed();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    setError('');
    try {
      await apiFetch(`${PATH}/${id}`, { method: 'DELETE', token });
      setLoaded({ token, list: complaints.filter((c) => c.id !== id) });
      changed();
    } catch (err) {
      fail(err);
    }
  };

  const markResolved = async (id, resolvedOn) => {
    setError('');
    try {
      const saved = await apiFetch(`${PATH}/${id}`, { method: 'PATCH', token, body: { resolvedOn } });
      setLoaded({ token, list: complaints.map((c) => (c.id === id ? saved : c)) });
      changed();
    } catch (err) {
      fail(err);
    }
  };

  const now = today();
  const ready = state && problem;

  return (
    <div className="dh-tracked">
      <h3>Track a complaint you have made</h3>
      {totals && (
        <p className="dh-note">
          {outcomeText(totals)} Counted from complaints people track on this site and mark resolved
          themselves: not official figures, and not about any one officer.
        </p>
      )}
      {!token && (
        <>
          <p className="dh-note">Only tracking needs an account: an email and a password.</p>
          <SmallSignUp />
        </>
      )}

      {token && !ready && <p className="dh-note">Choose your state and problem above to add one.</p>}
      {token && ready && (
        <form className="dh-fields" onSubmit={save}>
          <label>Office you complained to<input value={body} onChange={(e) => setBody(e.target.value)} maxLength={200} required /></label>
          <label>Reference number they gave you<input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={60} required /></label>
          <label>Date you complained<input type="date" value={filedOn} max={now} onChange={(e) => setFiledOn(e.target.value)} required /></label>
          <button type="submit" className="dh-button" disabled={busy}>Track this complaint</button>
        </form>
      )}
      {error && <p className="dh-error" role="alert">{error}</p>}

      <ul>
        {complaints.map((complaint) => {
          const status = complaint.resolvedOn
            ? { state: 'resolved' }
            : followUp({ filedOn: complaint.filedOn, hours: complaint.limitHours }, now);
          return (
            <li key={complaint.id} className={`dh-${status.state}`}>
              <strong>{complaint.problem}</strong>, {complaint.body} ({complaint.state}), ref {complaint.reference}, {complaint.filedOn}
              <div>
                {status.state === 'overdue' && `Overdue: the limit ended on ${status.due}. Escalate now.`}
                {status.state === 'waiting' && `Within the limit until ${status.due}.`}
                {status.state === 'no-limit' && `${status.days} day(s) so far. No published limit.`}
                {status.state === 'resolved' && `Resolved on ${complaint.resolvedOn}.`}
              </div>
              {status.state !== 'resolved' && <CopyBox label="RTI application draft" text={rtiText(complaint)} />}
              {status.state !== 'waiting' && status.state !== 'resolved' && <IfIgnored state={complaint.state} />}
              {status.state === 'resolved' ? (
                <button type="button" className="dh-button" onClick={() => markResolved(complaint.id, null)}>Reopen</button>
              ) : (
                <button type="button" className="dh-button" onClick={() => markResolved(complaint.id, now)}>Mark resolved today</button>
              )}{' '}
              <button type="button" className="dh-button" onClick={() => remove(complaint.id)}>Remove</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
