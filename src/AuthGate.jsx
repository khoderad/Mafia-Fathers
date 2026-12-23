import { useState } from 'react';
import { supabase } from './supabaseClient';
import './nexora-login.css';

const labels = {
  fa: {
    email: 'ایمیل شما', password: 'رمز عبور شما', login: 'ورود', register: 'ایجاد حساب جدید',
    forgot: 'رمز عبور را فراموش کرده‌اید؟', back: 'بازگشت به ورود', username: 'نام بازیکن (انگلیسی، ۳ تا ۲۴ حرف)',
    send: 'ارسال لینک بازیابی', wait: 'لطفاً صبر کنید…',
    resend: 'ارسال مجدد ایمیل تأیید', resendHint: 'ایمیل تأیید را دریافت نکرده‌اید؟',
    version: 'نسخه ۱.۰.۰', checkEmail: 'لینک بازیابی رمز عبور به ایمیل شما ارسال شد. صندوق ورودی و هرزنامه (Spam) را بررسی کنید.',
    created: 'حساب کاربری ساخته شد! لینک تأیید به ایمیل شما ارسال شد؛ لطفاً صندوق ورودی و پوشه هرزنامه (Spam) را بررسی کنید.',
    duplicate: 'این ایمیل قبلاً ثبت شده است. لطفاً وارد شوید یا از بخش فراموشی رمز عبور استفاده کنید.',
    welcome: 'به نکسورا سیتی خوش آمدید.',
    reset: 'رمز عبور جدید', update: 'به‌روزرسانی رمز عبور',
  },
  en: {
    email: 'Email Address', password: 'Password', login: 'Sign In', register: 'Create Account',
    forgot: 'Forgot Password?', back: 'Back to Sign In', username: 'Player Name (3–24 chars)',
    send: 'Send Reset Link', wait: 'Please wait…',
    resend: 'Resend confirmation', resendHint: "Didn't receive the confirmation email?",
    version: 'Version 1.0.0', checkEmail: 'Password reset link sent. Check your inbox and spam folder.',
    created: 'Account created! A confirmation link has been sent to your email. Check your inbox and spam folder.',
    duplicate: 'This email is already registered. Please sign in or reset your password.',
    welcome: 'Welcome to Nexora City.',
    reset: 'New Password', update: 'Update Password',
  },
};

function translateAuthError(message, fa) {
  const raw = String(message || '');
  const low = raw.toLowerCase();
  if (!fa) return raw || 'Unable to continue. Please try again.';
  if (low.includes('invalid login credentials')) return 'ایمیل یا رمز عبور نادرست است.';
  if (low.includes('email not confirmed')) return 'ایمیل شما هنوز تأیید نشده است. صندوق ورودی و پوشه هرزنامه (Spam) را بررسی کنید یا «ارسال مجدد ایمیل تأیید» را بزنید.';
  if (low.includes('user already registered') || low.includes('already exists')) return 'این ایمیل قبلاً ثبت‌نام شده است. لطفاً وارد شوید یا رمز عبور را بازیابی کنید.';
  if (low.includes('rate limit') || low.includes('over_email_send_rate_limit') || low.includes('security purposes')) {
    return 'تعداد درخواست‌های ارسال ایمیل زیاد بوده است. لطفاً چند دقیقه صبر کنید و دوباره امتحان کنید.';
  }
  if (low.includes('password should be at least')) return 'رمز عبور باید حداقل ۸ کاراکتر باشد.';
  if (low.includes('unable to validate email') || low.includes('invalid email')) return 'آدرس ایمیل واردشده معتبر نیست.';
  if (low.includes('signup is disabled')) return 'ثبت‌نام موقتاً غیرفعال است.';
  if (low.includes('network') || low.includes('failed to fetch')) return 'خطا در اتصال به سرور. اینترنت خود را بررسی کنید و دوباره تلاش کنید.';
  return raw || 'عملیات ناموفق بود. دوباره تلاش کنید.';
}

function EyeIcon({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true">
      <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true">
      <path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.2 0-10-7-10-7a18.2 18.2 0 0 1 4.1-5" />
      <path d="M9.9 4.2A9.9 9.9 0 0 1 12 4c6.2 0 10 7 10 7a18.4 18.4 0 0 1-2.2 3.2" />
      <path d="M1 1l22 22" />
      <path d="M14.1 14.1a3 3 0 0 1-4.2-4.2" />
    </svg>
  );
}

export default function AuthGate() {
  const [language, setLanguage] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info'); // info | ok | err
  const t = labels[language] || labels.fa;
  const fa = language === 'fa';

  async function resendConfirmation() {
    if (!supabase) { setMessageType('err'); setMessage(fa ? 'تنظیمات سرور فعال نیست.' : 'Server configuration is unavailable.'); return; }
    if (!email.trim()) { setMessageType('err'); setMessage(fa ? 'ابتدا ایمیل خود را وارد کنید.' : 'Enter your email address first.'); return; }
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin + '/' },
      });
      if (error) throw error;
      setMessageType('ok');
      setMessage(fa ? 'در صورت نیاز، ایمیل تأیید مجدداً ارسال شد. صندوق ورودی و هرزنامه (Spam) را بررسی کنید.' : 'If confirmation is pending, a new email has been sent. Check your inbox and spam folder.');
    } catch (error) {
      setMessageType('err');
      setMessage(translateAuthError(error.message, fa));
    } finally { setBusy(false); }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!supabase) { setMessageType('err'); setMessage(fa ? 'تنظیمات سرور فعال نیست.' : 'Server configuration is unavailable.'); return; }
    setBusy(true); setMessage('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + '/' });
        if (error) throw error;
        setMessageType('ok');
        setMessage(t.checkEmail);
      } else if (mode === 'register') {
        const cleanUsername = username.trim();
        if (!/^[A-Za-z0-9_]{3,24}$/.test(cleanUsername)) {
          throw new Error(fa ? 'نام بازیکن باید ۳ تا ۲۴ حرف انگلیسی، عدد یا زیرخط (_) باشد.' : 'Player name must be 3–24 letters, numbers or underscores.');
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: cleanUsername, family_name: 'New Family' },
            emailRedirectTo: window.location.origin + '/',
          },
        });
        if (error) throw error;
        // Supabase returns empty identities when email already exists and confirmation is enabled.
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setMessageType('err');
          setMessage(t.duplicate);
        } else {
          setMessageType('ok');
          setMessage(data.session ? t.welcome : t.created);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessageType('err');
      setMessage(translateAuthError(error.message, fa));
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
          <label className="nexora-login-field"><span className="nexora-field-icon">♟</span><input value={username} onChange={e=>setUsername(e.target.value)} placeholder={t.username} minLength={3} maxLength={24} autoComplete="username" dir="ltr" required /></label>
        </>}
        <label className="nexora-login-field">
          <span className="nexora-field-icon">✉</span>
          <input type="email" autoComplete="email" placeholder={t.email} value={email} onChange={e=>setEmail(e.target.value)} dir="ltr" required />
        </label>
        {mode !== 'forgot' && <label className="nexora-login-field nexora-pw-field">
          <span className="nexora-field-icon">▣</span>
          <input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={t.password} value={password} onChange={e=>setPassword(e.target.value)} minLength={8} dir="ltr" required />
          <button type="button" className="nexora-pw-toggle" onClick={() => setShowPassword(v => !v)} aria-label={fa ? 'نمایش یا مخفی کردن رمز عبور' : 'Show or hide password'}>
            <EyeIcon open={showPassword} />
          </button>
        </label>}
        {mode === 'login' && <button type="button" className="nexora-login-forgot nexora-auth-forgot" onClick={()=>{setMode('forgot');setMessage('');}}>{t.forgot}</button>}
        <button type="submit" className="nexora-login-primary" disabled={busy}>{busy ? t.wait : mode === 'forgot' ? t.send : mode === 'register' ? t.register : t.login}</button>
        {mode !== 'login' && <button type="button" className="nexora-login-secondary nexora-auth-secondary" onClick={()=>{setMode('login');setMessage('');}}>{t.back}</button>}
        {mode === 'login' && <button type="button" className="nexora-login-register" onClick={()=>{setMode('register');setMessage('');}}>{t.register}</button>}
        {mode !== 'forgot' && <button type="button" className="nexora-login-forgot nexora-auth-resend" onClick={resendConfirmation} disabled={busy}>{t.resendHint} · {t.resend}</button>}
        {message && <p className={`nexora-login-message is-${messageType}`} role="status">{message}</p>}
      </form>
    </section>
    <div className="nexora-login-version"><b>NEXORA CITY</b><small>{t.version}</small></div>
  </main>;
}

export function ResetPassword({ onComplete }) {
  const [language] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const fa = language === 'fa';
  async function submit(event) {
    event.preventDefault();
    if (!supabase) { setMessageType('err'); setMessage(fa ? 'تنظیمات سرور فعال نیست.' : 'Server configuration is unavailable.'); return; }
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessageType('ok');
      setMessage(fa ? 'رمز عبور با موفقیت تغییر کرد.' : 'Password updated successfully.');
      onComplete?.();
    } catch (error) {
      setMessageType('err');
      setMessage(translateAuthError(error.message, fa));
    } finally { setBusy(false); }
  }
  return <main className="nexora-login-screen nexora-auth-screen" dir={fa ? 'rtl' : 'ltr'}>
    <div className="nexora-login-world" aria-hidden="true" /><div className="nexora-login-shade" />
    <section className="nexora-login-content nexora-auth-content">
      <header className="nexora-login-brand nexora-auth-brand"><div className="nexora-auth-logo"><span>NEXORA</span><strong>CITY</strong></div></header>
      <form className="nexora-login-panel nexora-auth-panel" onSubmit={submit}>
        <label className="nexora-login-field nexora-pw-field">
          <span className="nexora-field-icon">▣</span>
          <input type={showPassword ? 'text' : 'password'} value={password} onChange={e=>setPassword(e.target.value)} minLength={8} autoComplete="new-password" placeholder={fa ? 'رمز عبور جدید' : 'New Password'} dir="ltr" required />
          <button type="button" className="nexora-pw-toggle" onClick={() => setShowPassword(v => !v)} aria-label={fa ? 'نمایش یا مخفی کردن رمز عبور' : 'Show or hide password'}>
            <EyeIcon open={showPassword} />
          </button>
        </label>
        <button type="submit" className="nexora-login-primary" disabled={busy}>{busy ? (fa ? 'لطفاً صبر کنید…' : 'Please wait…') : (fa ? 'به‌روزرسانی رمز عبور' : 'Update Password')}</button>
        {message && <p className={`nexora-login-message is-${messageType}`} role="status">{message}</p>}
      </form>
    </section>
  </main>;
}
