import { useState } from 'react';
import { supabase } from './supabaseClient';
import ThreeCityPreview from './ThreeCityPreview.jsx';

const copy = {
  en: {
    tagline: 'BUILD • GROW • THRIVE', email: 'Email Address', password: 'Password',
    login: 'Login', register: 'Register New Account', forgot: 'Forgot Password?',
    create: 'Create your Nexora account', back: 'Back to Login', send: 'Send Reset Link',
    name: 'Player Name', family: 'Family Name', busy: 'Please wait…',
    loginTitle: 'A Greater City Awaits You!', success: 'Check your email for the next step.',
    loginError: 'Unable to continue. Check your details and try again.',
    version: 'Version 1.0.0', or: 'or'
  },
  fa: {
    tagline: 'بساز • رشد کن • بدرخش', email: 'آدرس ایمیل', password: 'رمز عبور',
    login: 'ورود به شهر', register: 'ساخت حساب جدید', forgot: 'رمز عبور را فراموش کرده‌اید؟',
    create: 'ساخت حساب نکساورا', back: 'بازگشت به ورود', send: 'ارسال لینک بازیابی',
    name: 'نام بازیکن', family: 'نام خانواده', busy: 'لطفاً صبر کنید…',
    loginTitle: 'شهری بزرگ‌تر در انتظار توست!', success: 'برای ادامه، ایمیلت را بررسی کن.',
    loginError: 'ورود انجام نشد. اطلاعات را بررسی و دوباره تلاش کن.',
    version: 'نسخه ۱.۰.۰', or: 'یا'
  }
};

function NexoraMark() {
  return <svg className="nexora-brand-emblem" viewBox="0 0 520 170" role="img" aria-label="Nexora City">
    <defs>
      <linearGradient id="nx-metal" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff"/><stop offset=".48" stopColor="#d7efff"/><stop offset="1" stopColor="#6b9fce"/></linearGradient>
      <linearGradient id="nx-gold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff1a8"/><stop offset=".5" stopColor="#ffc83e"/><stop offset="1" stopColor="#b96b09"/></linearGradient>
      <linearGradient id="nx-blue" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#052a59"/><stop offset=".5" stopColor="#087dc8"/><stop offset="1" stopColor="#041b42"/></linearGradient>
      <filter id="nx-shadow" x="-20%" y="-30%" width="140%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feOffset dy="5"/><feComponentTransfer><feFuncA type="linear" slope=".8"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <g opacity=".95" fill="url(#nx-blue)" stroke="#74caff" strokeWidth="2">
      <path d="M92 75V39h20v36M119 75V18h25v57M151 75V3h30v72M188 75V31h24v44M220 75V13h25v62M250 75V0h29v75M286 75V22h24v53M318 75V8h29v67M355 75V34h23v41M384 75V17h25v58"/>
      <path d="M164 14h4M262 10h5M328 20h5" stroke="#fff" strokeWidth="3"/>
    </g>
    <path d="M25 86L68 62H452L495 86L469 126H51Z" fill="url(#nx-blue)" stroke="#74d2ff" strokeWidth="5" filter="url(#nx-shadow)"/>
    <text x="260" y="107" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="68" fontWeight="900" letterSpacing="-2" fill="url(#nx-metal)" stroke="#06234d" strokeWidth="5" paintOrder="stroke" filter="url(#nx-shadow)">NEXORA</text>
    <path d="M85 123H205L218 143H105Z M435 123H315L302 143H415Z" fill="url(#nx-gold)" stroke="#7d4a0b" strokeWidth="2"/>
    <text x="260" y="148" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="37" fontWeight="900" letterSpacing="4" fill="url(#nx-gold)" stroke="#57320a" strokeWidth="2" paintOrder="stroke">CITY</text>
  </svg>;
}

export default function NexoraLogin() {
  const [language, setLanguage] = useState(() => localStorage.getItem('mf-language') || 'en');
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [family, setFamily] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const t = copy[language] || copy.en;
  const fa = language === 'fa';

  async function submit(event) {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true); setMessage('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + '/' });
        if (error) throw error;
        setMessage(t.success);
      } else if (mode === 'register') {
        if (!/^[A-Za-z0-9_]{3,24}$/.test(username.trim())) throw new Error('Player name must be 3–24 letters, numbers or underscores.');
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { username: username.trim(), family_name: family.trim() || 'New Family' }, emailRedirectTo: window.location.origin + '/' }
        });
        if (error) throw error;
        if (!data.session) setMessage(t.success);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error?.message || t.loginError);
    } finally { setBusy(false); }
  }

  return <main className="nexora-login-screen" dir={fa ? 'rtl' : 'ltr'}>
    <div className="nexora-login-world"><ThreeCityPreview onSelect={() => {}} themeMode="day" silent /></div>
    <div className="nexora-login-shade" />
    <div className="nexora-language-wrap">
      <span aria-hidden="true">◎</span>
      <select aria-label="Language" value={language} onChange={e => { setLanguage(e.target.value); localStorage.setItem('mf-language', e.target.value); }}>
        <option value="en">English</option><option value="fa">فارسی</option>
      </select>
      <span aria-hidden="true">⌄</span>
    </div>
    <section className="nexora-login-content">
      <header className="nexora-login-brand">
        <NexoraMark />
        <p>{t.tagline}</p>
      </header>
      <form className="nexora-login-panel" onSubmit={submit}>
        <label className="nexora-login-field">
          <span className="nexora-field-icon">✉</span>
          <input type="email" autoComplete="email" placeholder={t.email} value={email} onChange={e=>setEmail(e.target.value)} required />
        </label>
        {mode !== 'forgot' && <>
          {mode === 'register' && <>
            <label className="nexora-login-field"><span className="nexora-field-icon">♟</span><input value={username} onChange={e=>setUsername(e.target.value)} placeholder={t.name} minLength={3} maxLength={24} required /></label>
            <label className="nexora-login-field"><span className="nexora-field-icon">⌂</span><input value={family} onChange={e=>setFamily(e.target.value)} placeholder={t.family} maxLength={32} /></label>
          </>}
          <label className="nexora-login-field">
            <span className="nexora-field-icon">▣</span>
            <input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={t.password} value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required />
            <span className="nexora-password-eye" aria-hidden="true">◉</span>
          </label>
        </>}
        <button className="nexora-login-primary" disabled={busy}>{busy ? t.busy : mode === 'forgot' ? t.send : mode === 'register' ? t.register : t.login}<span>↗</span></button>
        {mode === 'login' && <div className="nexora-login-or"><i/>{t.or}<i/></div>}
        {mode !== 'register' && mode !== 'forgot' && <button type="button" className="nexora-login-register" onClick={()=>{setMode('register');setMessage('');}}><span>♟</span>{t.register}</button>}
        {mode === 'register' && <button type="button" className="nexora-login-secondary" onClick={()=>{setMode('login');setMessage('');}}>{t.back}</button>}
        {mode === 'login' && <button type="button" className="nexora-login-forgot" onClick={()=>{setMode('forgot');setMessage('');}}>ⓘ　{t.forgot}</button>}
        {mode === 'forgot' && <button type="button" className="nexora-login-forgot" onClick={()=>{setMode('login');setMessage('');}}>{t.back}</button>}
        {message && <p className="nexora-login-message" role="status">{message}</p>}
      </form>
    </section>
    <div className="nexora-login-version"><span>🎮</span><div><b>Nexora City</b><small>{t.version}</small></div></div>
    <p className="nexora-login-footer">{t.loginTitle}<i/></p>
  </main>;
}
