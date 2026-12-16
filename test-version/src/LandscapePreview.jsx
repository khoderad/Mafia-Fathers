import { useEffect, useState } from 'react';
import { CityMap } from './App.jsx';
import ThreeCityPreview from './ThreeCityPreview.jsx';
import { supabase } from './supabaseClient';

const noAction = () => {};
const readLevels = () => {
  try { return { master:70, city:60, music:80, ...JSON.parse(localStorage.getItem('mf-sound-levels') || '{}') }; }
  catch { return { master:70, city:60, music:80 }; }
};
const iranNight = () => {
  const hour = Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
  return hour >= 19 || hour < 6;
};

export default function LandscapePreview() {
  const [selected, setSelected] = useState(null);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [renderer, setRenderer] = useState('three');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('mf-theme-mode') || 'auto');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('mf-sound-enabled') !== 'false');
  const [soundLevels, setSoundLevels] = useState(readLevels);
  const [language, setLanguage] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const fa = language === 'fa';
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [accountLoading, setAccountLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginMessage, setLoginMessage] = useState('');
  const [cash, setCash] = useState(0);
  const [respect, setRespect] = useState(0);
  const [power, setPower] = useState(0);
  const [incomePerHour, setIncomePerHour] = useState(0);
  const [accountMessage, setAccountMessage] = useState('');

  useEffect(() => {
    if (!supabase) { setAuthReady(true); setAccountLoading(false); return; }
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) setAccountMessage(error.message);
      setSession(data?.session ?? null);
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setProfile(null);
      setAccountLoading(Boolean(nextSession));
      if (!nextSession) {
        setCash(0); setRespect(0); setPower(0); setIncomePerHour(0);
      }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) {
      setAccountLoading(false);
      return;
    }
    let cancelled = false;
    async function loadAccountSnapshot() {
      setAccountLoading(true);
      setAccountMessage('');
      const user = session.user;
      const [profileResult, saveResult, economyResult] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase.from('game_saves').select('save_data').eq('user_id', user.id).maybeSingle(),
        supabase.rpc('get_player_economy_snapshot'),
      ]);
      if (cancelled) return;
      if (profileResult.error) setAccountMessage(profileResult.error.message);
      if (saveResult.error) setAccountMessage(saveResult.error.message);
      if (economyResult.error) setAccountMessage(economyResult.error.message);
      const player = profileResult.data || {
        username: user.email?.split('@')[0] || 'PLAYER',
        family_name: 'INDEPENDENT',
        created_at: user.created_at,
      };
      setProfile(player);
      const saved = saveResult.data?.save_data || {};
      const snapshot = economyResult.data || {};
      const walletMode = snapshot.mode === 'wallet';
      const nextCash = walletMode ? Number(snapshot.wallet_balance) || 0 : Number(saved.cash) || 0;
      const nextRespect = walletMode ? Number(snapshot.respect) || 0 : Number(saved.respect) || 0;
      const buildings = Array.isArray(saved.buildings) ? saved.buildings : [];
      const territories = Array.isArray(saved.territories) ? saved.territories : [];
      const nextPower = buildings.reduce((sum, building) => sum + (Number(building.level) || 1) * 100, 0);
      const rates = { Business: 120, Operations: 80, Security: 45, Storage: 65, HQ: 0 };
      const buildingIncome = buildings.reduce((sum, building) =>
        sum + Number(building.marketRate ?? rates[building.type] ?? 50) * (Number(building.level) || 1), 0);
      const territoryIncome = territories.filter(item => item.controlled).reduce((sum, item) => sum + (Number(item.income) || 0), 0);
      setCash(nextCash);
      setRespect(nextRespect);
      setPower(nextPower);
      setIncomePerHour(buildingIncome + territoryIncome);
      setAccountLoading(false);
    }
    loadAccountSnapshot().catch(error => {
      if (!cancelled) {
        setAccountMessage(error?.message || 'Could not load account data.');
        setAccountLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [session?.user?.id]);


  useEffect(() => { localStorage.setItem('mf-theme-mode', themeMode); }, [themeMode]);
  useEffect(() => { localStorage.setItem('mf-sound-enabled', String(soundEnabled)); }, [soundEnabled]);
  useEffect(() => {
    localStorage.setItem('mf-sound-levels', JSON.stringify(soundLevels));
    window.dispatchEvent(new CustomEvent('mf-audio-settings-change', { detail: { enabled: soundEnabled, levels: soundLevels } }));
  }, [soundEnabled, soundLevels]);
  useEffect(() => { localStorage.setItem('mf-language', language); document.documentElement.lang = language; }, [language]);

  if (!authReady || (session && accountLoading)) return <div className="auth-screen"><div className="auth-card"><h1>MAFIA FATHERS</h1><p>{fa?'در حال دریافت اطلاعات حساب…':'Loading account data…'}</p></div></div>;

  const joined = session && profile?.created_at ? new Date(profile.created_at).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US') : '—';
  const username = session ? (profile?.username || session.user.email?.split('@')[0] || 'PLAYER') : (fa?'ورود به حساب':'SIGN IN');
  const familyName = session ? (profile?.family_name || 'INDEPENDENT') : (fa?'اطلاعات نسخه اصلی':'MAIN ACCOUNT');
  const signIn = async event => {
    event.preventDefault();
    if (!supabase) return;
    setLoginBusy(true); setLoginMessage('');
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail.trim(), password: loginPassword });
    if (error) setLoginMessage(error.message);
    else { setLoginOpen(false); setLoginPassword(''); }
    setLoginBusy(false);
  };

  return (
    <main className="app game-app landscape-preview-app">
      <div className="mf-game-hud">
        <div className="mf-profile-hud-card">
          <button type="button" className="mf-player-card profile-island-trigger" onClick={() => session ? setProfileOpen(true) : setLoginOpen(true)} aria-label={fa?'نمایش پروفایل بازیکن':'Open player profile'}>
            <span className="mf-player-avatar">{username.slice(0,1).toUpperCase()}</span>
            <span className="mf-player-info"><b>{username}</b><small>{familyName} · DON</small><span className="mf-level-line"><strong>{fa?'عضویت':'JOINED'}</strong><small>{joined}</small></span></span>
          </button>
        </div>
        <div className="mf-resource-bar">
          <div className="mf-resource cash"><span className="mf-resource-icon">💵</span><span><small>{fa?'پول نقد':'CASH'}</small><b>$ {session ? cash.toLocaleString('en-US') : '—'}</b></span><button type="button" aria-label="Cash details" onClick={()=>session ? setProfileOpen(true) : setLoginOpen(true)}>+</button></div>
          <div className="mf-resource respect"><span className="mf-resource-icon">⭐</span><span><small>{fa?'اعتبار':'RESPECT'}</small><b>{session ? respect.toLocaleString('en-US') : '—'}</b></span><button type="button" aria-label="Respect details" onClick={()=>session ? setProfileOpen(true) : setLoginOpen(true)}>+</button></div>
          <div className="mf-resource power"><span className="mf-resource-icon">⚡</span><span><small>{fa?'قدرت':'POWER'}</small><b>{session ? power.toLocaleString('en-US') : '—'}</b></span><button type="button" aria-label="Power details" onClick={()=>session ? setProfileOpen(true) : setLoginOpen(true)}>+</button></div>
          <div className="mf-resource income"><span className="mf-resource-icon">📈</span><span><small>{fa?'درآمد / ساعت':'INCOME / H'}</small><b>$ {session ? incomePerHour.toLocaleString('en-US') : '—'}</b></span><button type="button" aria-label="Income details" onClick={()=>session ? setProfileOpen(true) : setLoginOpen(true)}>+</button></div>
        </div>
        <div className="mf-hud-actions"><button type="button" aria-label="Player profile" title="Player profile" onClick={()=>session ? setProfileOpen(true) : setLoginOpen(true)}>👤</button></div>
      </div>
      <section className="content-grid city-screen">
        <div className="city-panel map-full-panel">
          <div className="panel-heading map-heading" style={{ position: 'absolute', zIndex: 100, pointerEvents: 'auto' }}>
            <div><p className="eyebrow">RENDERER COMPARISON</p><h2>Little Italy District</h2></div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" style={{ position: 'relative', zIndex: 101, pointerEvents: 'auto' }} className={renderer === 'three' ? 'gold-button' : 'muted-action'} onClick={() => setRenderer('three')}>THREE.JS 3D</button>
              <button type="button" style={{ position: 'relative', zIndex: 101, pointerEvents: 'auto' }} className={renderer === 'svg' ? 'gold-button' : 'muted-action'} onClick={() => setRenderer('svg')}>CURRENT SVG</button>
            </div>
          </div>
          <div className="landscape-renderer-viewport">
            {renderer === 'three' ? <ThreeCityPreview key="three-renderer" onSelect={setSelected} themeMode={themeMode} /> : (
              <CityMap buildings={[]} selected={selected} onSelect={setSelected} plots={[]} selectedPlot={selectedPlot} onSelectPlot={setSelectedPlot} cityStructures={[]} residentialBuildings={[]} onSelectResidentialBuilding={noAction} adminMode={false} onSelectCityLot={noAction} onVisitCityBuilding={noAction} session={null} profile={{ username: 'PREVIEW' }} />
            )}
          </div>
        </div>
      </section>


      {loginOpen && <div className="mf-overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setLoginOpen(false);}}>
        <section className="mf-profile-modal" role="dialog" aria-modal="true" aria-labelledby="mf-preview-login-title">
          <header className="mf-modal-head"><div><p className="eyebrow">MAFIA FATHERS · SECURE SIGN IN</p><h2 id="mf-preview-login-title">{fa?'ورود به حساب اصلی':'SIGN IN TO MAIN ACCOUNT'}</h2></div><button type="button" onClick={()=>setLoginOpen(false)} aria-label="Close sign in">×</button></header>
          <form onSubmit={signIn}>
            <div className="mf-profile-field"><label>EMAIL</label><input type="email" autoComplete="email" required value={loginEmail} onChange={event=>setLoginEmail(event.target.value)} placeholder="your@email.com"/></div>
            <div className="mf-profile-field"><label>{fa?'رمز عبور':'PASSWORD'}</label><input type="password" autoComplete="current-password" required value={loginPassword} onChange={event=>setLoginPassword(event.target.value)} placeholder={fa?'رمز عبور حساب اصلی':'Main game account password'}/></div>
            <button type="submit" className="gold-button" disabled={loginBusy}>{loginBusy?(fa?'در حال ورود…':'SIGNING IN…'):(fa?'ورود و دریافت اطلاعات':'SIGN IN & LOAD PROFILE')}</button>
          </form>
          {loginMessage && <p className="mf-message">{loginMessage}</p>}
          <p className="mf-profile-note">{fa?'فقط اطلاعات حساب خوانده می‌شود؛ موجودی و ذخیره بازی در این نسخه قابل تغییر نیست.':'This preview reads your main account only. Balance and saved game data cannot be changed here.'}</p>
        </section>
      </div>}
      {profileOpen && <div className="mf-overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setProfileOpen(false);}}>
        <section className="mf-profile-modal" role="dialog" aria-modal="true" aria-labelledby="mf-preview-profile-title">
          <header className="mf-modal-head"><div><p className="eyebrow">MAFIA FATHERS · ACCOUNT</p><h2 id="mf-preview-profile-title">{fa?'پروفایل بازیکن':'PLAYER PROFILE'}</h2></div><button type="button" onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
          <div className="mf-profile-stats">
            <div className="mf-profile-stat"><span>{fa?'نام بازیکن':'PLAYER'}</span><strong>{username}</strong></div>
            <div className="mf-profile-stat"><span>{fa?'خانواده':'FAMILY'}</span><strong>{familyName}</strong></div>
            <div className="mf-profile-stat"><span>{fa?'موجودی نقدی':'CASH BALANCE'}</span><strong>$ {cash.toLocaleString('en-US')}</strong></div>
            <div className="mf-profile-stat"><span>{fa?'اعتبار':'RESPECT'}</span><strong>{respect.toLocaleString('en-US')}</strong></div>
            <div className="mf-profile-stat"><span>{fa?'قدرت شهر':'CITY POWER'}</span><strong>{power.toLocaleString('en-US')}</strong></div>
            <div className="mf-profile-stat"><span>{fa?'درآمد ساعتی':'HOURLY INCOME'}</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong></div>
            <div className="mf-profile-stat"><span>{fa?'تاریخ عضویت':'JOINED'}</span><strong>{joined}</strong></div>
            <div className="mf-profile-stat"><span>EMAIL</span><strong>{session.user.email}</strong></div>
          </div>
          <p className="mf-profile-note">{fa?'این پنل فقط اطلاعات حساب و دارایی‌ها را از نسخه اصلی می‌خواند؛ هیچ تغییری در موجودی یا ذخیره بازی ثبت نمی‌کند.':'Read-only account snapshot from the main game. This preview does not write to your balance or save data.'}</p>
          {accountMessage && <p className="mf-message">{accountMessage}</p>}
          <button type="button" className="muted-action" onClick={()=>supabase.auth.signOut()}>{fa?'خروج از حساب':'SIGN OUT'}</button>
        </section>
      </div>}

      <button type="button" className="mf-preview-settings-trigger" aria-label={fa?'تنظیمات':'Settings'} title={fa?'تنظیمات':'Settings'} onClick={() => setSettingsOpen(true)}>⚙</button>

      {settingsOpen && <div className="mf-settings-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setSettingsOpen(false); }}>
        <section className="mf-settings-modal" role="dialog" aria-modal="true" aria-labelledby="mf-settings-title">
          <header className="mf-settings-head"><div className="mf-settings-title-wrap"><span className="mf-settings-gear">⚙</span><h2 id="mf-settings-title">{fa?'تنظیمات':'SETTINGS'}</h2></div><button type="button" className="mf-settings-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings">×</button></header>
          <div className="mf-settings-main-grid">
          <div className="mf-settings-section">
            <div className="mf-settings-label"><span className="mf-settings-symbol">◐</span><b>{fa?'حالت نمایش':'DISPLAY MODE'}</b></div>
            <div className="mf-settings-choice-row">
              {[['auto','◷',fa?'اتوماتیک':'AUTO'],['day','☀',fa?'روز':'DAY'],['night','☾',fa?'شب':'NIGHT']].map(([mode,icon,label]) => <button type="button" key={mode} className={'mf-settings-choice '+(themeMode===mode?'active':'')} onClick={() => setThemeMode(mode)}><span>{icon}</span>{label}</button>)}
            </div>
            <p className="mf-settings-hint">{fa?'حالت اتوماتیک بر اساس ساعت ایران (تهران) تغییر می‌کند.':'Automatic mode follows Iran time (Tehran).'}</p>
          </div>
          <div className="mf-settings-section mf-audio-section">
            <div className="mf-settings-label"><span className="mf-settings-symbol">♫</span><b>{fa?'تنظیمات صدا':'SOUND SETTINGS'}</b><button type="button" className={'mf-sound-toggle '+(soundEnabled?'enabled':'')} onClick={() => { const next = !soundEnabled; setSoundEnabled(next); window.dispatchEvent(new CustomEvent('mf-audio-settings-change', { detail: { enabled: next, levels: soundLevels } })); }}><i/>{soundEnabled?(fa?'فعال':'ON'):(fa?'خاموش':'OFF')}</button></div>
            {[['master','🔊',fa?'صدای کلی':'Master volume'],['city','🏙',fa?'صدای شهر':'City ambience'],['music','♫',fa?'موزیک بازی':'Game music']].map(([key,icon,label]) => <label className="mf-volume-row" key={key}><span className="mf-volume-icon">{icon}</span><span className="mf-volume-name">{label}</span><input type="range" min="0" max="100" value={soundLevels[key]} onChange={e=>setSoundLevels(v=>({...v,[key]:Number(e.target.value)}))}/><output>{soundLevels[key]}٪</output></label>)}
          </div>
          </div>
          <div className="mf-settings-bottom-grid">
          <div className="mf-settings-section mf-language-section">
            <div className="mf-settings-label"><span className="mf-settings-symbol">文</span><b>{fa?'زبان بازی':'GAME LANGUAGE'}</b></div>
            <div className="mf-settings-choice-row mf-language-choices"><button type="button" className={'mf-settings-choice '+(language==='fa'?'active':'')} onClick={()=>setLanguage('fa')}>🇮🇷 فارسی</button><button type="button" className={'mf-settings-choice '+(language==='en'?'active':'')} onClick={()=>setLanguage('en')}>🇬🇧 English</button></div>
          </div>
          <footer className="mf-settings-footer">
            <button type="button" onClick={()=>{setSettingsOpen(false);window.dispatchEvent(new CustomEvent('mf-open-contact'));}}>✉<span>{fa?'پیام به ما':'CONTACT'}</span></button>
            <button type="button" onClick={()=>window.alert(fa?'Mafia Fathers · نسخه آزمایشی':'Mafia Fathers · Preview build')}>ⓘ<span>{fa?'درباره ما':'ABOUT'}</span></button>
            <button type="button" onClick={()=>window.alert(fa?'قوانین و مقررات بازی':'Game terms and rules')}>§<span>{fa?'قوانین و مقررات':'TERMS'}</span></button>
          </footer>
          </div>
          <div className="mf-settings-version">MF · v1.0.0</div>
        </section>
      </div>}
    </main>
  );
}
