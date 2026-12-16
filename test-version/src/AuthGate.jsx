import { useState } from 'react';
import { supabase } from './supabaseClient';

export default function AuthGate({ initialMode = 'signup', allowSignup = true } = {}) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function resendConfirmation() {
    if (!email.trim()) {
      setMessage('Enter your email address first.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: 'https://mafia-fathers.pages.dev/' },
      });
      if (error) throw error;
      setMessage('If this account is awaiting confirmation, a new confirmation email has been sent. Check your inbox and spam folder.');
    } catch (error) {
      setMessage(error.message || 'Could not resend the confirmation email. Please try again later.');
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: 'https://mafia-fathers.pages.dev/',
        });
        if (error) throw error;
        setMessage('If this email belongs to an account, a password reset link has been sent. Check your inbox and spam folder.');
      } else if (mode === 'signup') {
        const cleanUsername = username.trim();
        const cleanFamily = familyName.trim() || 'New Family';
        if (!/^[A-Za-z0-9_]{3,24}$/.test(cleanUsername)) {
          throw new Error('Username must be 3–24 characters: letters, numbers or underscore.');
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: cleanUsername, family_name: cleanFamily },
            emailRedirectTo: 'https://mafia-fathers.pages.dev/',
          },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage('Account created. Check your email to confirm it, then sign in.');
        } else {
          setMessage('Welcome to Nexora City. Loading your city...');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-screen">
    <div className="auth-card">
      <div className="brand-mark">NC</div>
      <p className="eyebrow">BUILD YOUR CITY. SHAPE YOUR LEGACY.</p>
      <h1>NEXORA CITY</h1>
      <p className="auth-subtitle">{mode === 'signup' ? 'BUILD YOUR COMMUNITY. CLAIM YOUR DISTRICT.' : mode === 'forgot' ? 'RECOVER YOUR ACCOUNT.' : 'WELCOME BACK TO THE CITY.'}</p>
      <div className="auth-switch">
        {allowSignup && <button className={mode === 'signup' ? 'active' : ''} onClick={() => {setMode('signup');setMessage('');}}>CREATE ACCOUNT</button>}
        <button className={mode === 'login' ? 'active' : ''} onClick={() => {setMode('login');setMessage('');}}>SIGN IN</button>
      </div>
      <form onSubmit={submit}>
        {mode === 'signup' && <>
          <label>PLAYER NAME</label>
          <input value={username} onChange={e=>setUsername(e.target.value)} minLength={3} maxLength={24} autoComplete="username" placeholder="e.g. DonVito" required />
          <label>FAMILY NAME</label>
          <input value={familyName} onChange={e=>setFamilyName(e.target.value)} maxLength={32} placeholder="e.g. Corleone Family" />
        </>}
        <label>EMAIL</label>
        <input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="don@example.com" required />
        {mode !== 'forgot' && <><label>PASSWORD</label>
        <input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="At least 8 characters" required /></>}
        <button className="auth-submit" disabled={busy}>{busy ? 'PLEASE WAIT...' : mode === 'signup' ? 'BUILD MY CITY ↗' : mode === 'forgot' ? 'SEND RESET LINK ↗' : 'ENTER THE CITY ↗'}</button>
      </form>
      {mode === 'login' && <button type="button" className="auth-text-link" onClick={() => {setMode('forgot');setMessage('');}}>FORGOT PASSWORD?</button>}
      {mode === 'forgot' && <button type="button" className="auth-text-link" onClick={() => {setMode('login');setMessage('');}}>← BACK TO SIGN IN</button>}
      {mode === 'signup' && <div className="auth-resend">
        <span className="auth-resend-icon" aria-hidden="true">↻</span>
        <div className="auth-resend-copy">
          <strong>EMAIL DIDN'T ARRIVE?</strong>
          <span>Check spam, or request a fresh confirmation link.</span>
        </div>
        <button type="button" className="auth-resend-button" onClick={resendConfirmation} disabled={busy}>
          {busy ? 'SENDING…' : 'RESEND'}
        </button>
      </div>}
      {message && <p className="auth-message">{message}</p>}
      <p className="auth-footnote">YOUR EMPIRE IS SAVED TO YOUR ACCOUNT</p>
    </div>
  </main>;
}


export function ResetPassword({ onComplete }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage('Password updated. Welcome back to Nexora City.');
      onComplete?.();
    } catch (error) {
      setMessage(error.message || 'Could not update your password. Request a new reset link.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-screen"><div className="auth-card">
    <div className="brand-mark">NC</div>
    <p className="eyebrow">ACCOUNT SECURITY</p>
    <h1>NEW PASSWORD</h1>
    <p className="auth-subtitle">SET A NEW KEY TO YOUR EMPIRE.</p>
    <form onSubmit={submit}>
      <label>NEW PASSWORD</label>
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} autoComplete="new-password" placeholder="At least 8 characters" required />
      <button className="auth-submit" disabled={busy}>{busy ? 'UPDATING…' : 'UPDATE PASSWORD ↗'}</button>
    </form>
    {message && <p className="auth-message">{message}</p>}
    <p className="auth-footnote">KEEP YOUR ACCOUNT SECURE</p>
  </div></main>;
}
