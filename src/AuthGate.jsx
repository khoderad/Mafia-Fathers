import { useState } from 'react';
import { supabase } from './supabaseClient';
import './nexora-login.css';

const labels = {
  fa: {
    email: 'ایمیل شما', password: 'رمز عبور شما', login: 'ورود', register: 'ایجاد حساب جدید',
    forgot: 'رمز عبور را فراموش کرده‌اید؟', back: 'بازگشت به ورود', username: 'نام بازیکن',
    send: 'ارسال لینک بازیابی', wait: 'لطفاً صبر کنید…',
    resend: 'ارسال مجدد ایمیل تأیید', resendHint: 'ایمیل تأیید را دریافت نکرده‌اید؟',
    version: 'نسخه ۱.۰.۰', checkEmail: 'برای ادامه، ایمیل خود را بررسی کنید.',
    created: 'حساب ساخته شد. ایمیل خود را برای تأیید بررسی کنید.',
    welcome: 'به نکساورا سیتی خوش آمدید.',
    reset: 'رمز عبور جدید', update: 'به‌روزرسانی رمز عبور',
  },
  en: {
    email: 'Email Address', password: 'Password', login: 'Sign In', register: 'Create Account',
    forgot: 'Forgot Password?', back: 'Back to Sign In', username: 'Player Name',
    send: 'Send Reset Link', wait: 'Please wait…',
    resend: 'Resend confirmation', resendHint: "Didn't receive the confirmation email?",
    version: 'Version 1.0.0', checkEmail: 'Check your email for the next step.',
    created: 'Account created. Check your email to confirm it.',
    welcome: 'Welcome to Nexora City.',
    reset: 'New Password', update: 'Update Password',
  },
};

export default function AuthGate() {
  const [language, setLanguage] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const t = labels[language] || labels.fa;
  const fa = language === 'fa';

  async function resendConfirmation() {
    if (!supabase) { setMessage(fa ? 'تنظیمات سرور فعال نیست.' : 'Server configuration is unavailable.'); return; }
    if (!email.trim()) { setMessage(fa ? 'ابتدا ایمیل خود را وارد کنید.' : 'Enter your email address first.'); return; }
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup', email: email.trim(),
        options: { emailRedirectTo: window.location.origin + '/' },
      });
      if (error) throw error;
      setMessage(fa ? 'در صورت نیاز، ایمیل تأیید مجدداً ارسال شد. صندوق ورودی و هرزنامه را بررسی کنید.' : 'If confirmation is pending, a new email has been sent. Check your inbox and spam folder.');
    } catch (error) {
      setMessage(error.message || (fa ? 'ارسال ایمیل ناموفق بود.' : 'Could not resend the confirmation email.'));
    } finally { setBusy(false); }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!supabase) { setMessage(fa ? 'تنظیمات سرور فعال نیست.' : 'Server configuration is unavailable.'); return; }
    setBusy(true); setMessage('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + '/' });
        if (error) throw error;
        setMessage(t.checkEmail);
      } else if (mode === 'register') {
        const cleanUsername = username.trim();
        if (!/^[A-Za-z0-9_]{3,24}$/.test(cleanUsername)) {
          throw new Error(fa ? 'نام بازیکن باید ۳ تا ۲۴ حرف، عدد یا زیرخط باشد.' : 'Player name must be 3–24 letters, numbers or underscores.');
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: {
            data: { username: cleanUsername, family_name: 'New Family' },
            emailRedirectTo: window.location.origin + '/',
          },
        });
        if (error) throw error;
        setMessage(data.session ? t.welcome : t.created);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message || (fa ? 'عملیات ناموفق بود. دوباره تلاش کنید.' : 'Unable to continue. Please try again.'));
    } finally { setBusy(false); }
  }

  return <main className="nexora-login-screen nexora-auth-screen" dir={fa ? 'rtl' : 'ltr'}>
    <div className="nexora-login-world" aria-hidden="true" />
    <div className="nexora-login-shade" />
    <div className="nexora-language-wrap">
      <span aria-hidden="true">◎</span>
      <select aria-label="Language" value={language} onChange={e => { setLanguage(e.target.value); localStorage.setItem('mf-language', e.target.value); }}>
        <option value="fa">فارسی</option><option value="en">English</option>
      </select>
      <span aria-hidden="true">⌄</span>
    </div>

    <section className="nexora-login-content nexora-auth-content">
      <header className="nexora-login-brand nexora-auth-brand" aria-label="Nexora City">
        <div className="nexora-auth-logo"><span>NEXORA</span><strong>CITY</strong></div>
      </header>
      <form className="nexora-login-panel nexora-auth-panel" onSubmit={submit}>
        {mode === 'register' && <>
          <label className="nexora-login-field"><span className="nexora-field-icon">♟</span><input value={username} onChange={e=>setUsername(e.target.value)} placeholder={t.username} minLength={3} maxLength={24} autoComplete="username" required /></label>
        </>}
        <label className="nexora-login-field">
          <span className="nexora-field-icon">✉</span>
          <input type="email" autoComplete="email" placeholder={t.email} value={email} onChange={e=>setEmail(e.target.value)} required />
        </label>
        {mode !== 'forgot' && <label className="nexora-login-field">
          <span className="nexora-field-icon">▣</span>
          <input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={t.password} value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required />
        </label>}
        {mode === 'login' && <button type="button" className="nexora-login-forgot nexora-auth-forgot" onClick={()=>{setMode('forgot');setMessage('');}}>{t.forgot}</button>}
        <button className="nexora-login-primary" disabled={busy}>{busy ? t.wait : mode === 'forgot' ? t.send : mode === 'register' ? t.register : t.login}</button>
        {mode !== 'login' && <button type="button" className="nexora-login-secondary nexora-auth-secondary" onClick={()=>{setMode('login');setMessage('');}}>{t.back}</button>}
        {mode === 'login' && <button type="button" className="nexora-login-register" onClick={()=>{setMode('register');setMessage('');}}>{t.register}</button>}
        {mode === 'register' && <button type="button" className="nexora-login-forgot nexora-auth-resend" onClick={resendConfirmation} disabled={busy}>{t.resendHint} · {t.resend}</button>}
        {message && <p className="nexora-login-message" role="status">{message}</p>}
      </form>
    </section>
    <div className="nexora-login-version"><b>NEXORA CITY</b><small>{t.version}</small></div>
  </main>;
}

export function ResetPassword({ onComplete }) {
  const [language] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const fa = language === 'fa';
  async function submit(event) {
    event.preventDefault();
    if (!supabase) { setMessage(fa ? 'تنظیمات سرور فعال نیست.' : 'Server configuration is unavailable.'); return; }
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage(fa ? 'رمز عبور با موفقیت تغییر کرد.' : 'Password updated successfully.');
      onComplete?.();
    } catch (error) {
      setMessage(error.message || (fa ? 'تغییر رمز عبور ناموفق بود.' : 'Could not update your password.'));
    } finally { setBusy(false); }
  }
  return <main className="nexora-login-screen nexora-auth-screen" dir={fa ? 'rtl' : 'ltr'}>
    <div className="nexora-login-world" aria-hidden="true" /><div className="nexora-login-shade" />
    <section className="nexora-login-content nexora-auth-content">
      <header className="nexora-login-brand nexora-auth-brand"><div className="nexora-auth-logo"><span>NEXORA</span><strong>CITY</strong></div></header>
      <form className="nexora-login-panel nexora-auth-panel" onSubmit={submit}>
        <label className="nexora-login-field"><span className="nexora-field-icon">▣</span><input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} autoComplete="new-password" placeholder={fa ? 'رمز عبور جدید' : 'New Password'} required /></label>
        <button className="nexora-login-primary" disabled={busy}>{busy ? (fa ? 'لطفاً صبر کنید…' : 'Please wait…') : (fa ? 'به‌روزرسانی رمز عبور' : 'Update Password')}</button>
        {message && <p className="nexora-login-message" role="status">{message}</p>}
      </form>
    </section>
  </main>;
}
