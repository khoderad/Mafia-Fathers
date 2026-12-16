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
  const [jobsOpen, setJobsOpen] = useState(false);
  const [selectedGovernmentJob, setSelectedGovernmentJob] = useState(null);
  const [jobPreviewNotice, setJobPreviewNotice] = useState('');
  const [jobsTab, setJobsTab] = useState('government');
  const [selectedBusinessType, setSelectedBusinessType] = useState(null);
  const [storeBusinessName, setStoreBusinessName] = useState('');
  const [gunShopBusinessName, setGunShopBusinessName] = useState('');
  const [storeBusinessCategory, setStoreBusinessCategory] = useState('فروشگاه موبایل');
  const [storeRequirementsAccepted, setStoreRequirementsAccepted] = useState(false);
  const [gunShopRequirementsAccepted, setGunShopRequirementsAccepted] = useState(false);
  const [taxiCompanyName, setTaxiCompanyName] = useState('');
  const [taxiRequirementsAccepted, setTaxiRequirementsAccepted] = useState(false);
  const [selectedIllegalJob, setSelectedIllegalJob] = useState('thief');
  const [illegalRequirementsAccepted, setIllegalRequirementsAccepted] = useState(false);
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
  const username = session ? (profile?.username || session.user.email?.split('@')[0] || 'PLAYER') : (fa?'ورود به حساب':'SIGN IN');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState('global');
  const [chatFamily, setChatFamily] = useState(null);
  const [chatFamilyLoading, setChatFamilyLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');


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


  // Resolve current family membership from the authoritative membership table.
  useEffect(() => {
    if (!supabase || !session?.user?.id) {
      setChatFamily(null);
      setChatFamilyLoading(false);
      return;
    }
    let alive = true;
    const refreshMembership = async () => {
      setChatFamilyLoading(true);
      const { data: membership, error } = await supabase.from('family_memberships').select('family_id').eq('user_id', session.user.id).maybeSingle();
      if (!alive) return;
      if (error) {
        setChatError(error.message);
        setChatFamily(null);
        setChatFamilyLoading(false);
        return;
      }
      if (!membership?.family_id) {
        setChatFamily(null);
        setChatMessages([]);
        setChatFamilyLoading(false);
        setChatTab(current => current === 'family' ? 'global' : current);
        return;
      }
      const { data: family, error: familyError } = await supabase.from('families').select('id,name').eq('id', membership.family_id).maybeSingle();
      if (!alive) return;
      if (familyError) setChatError(familyError.message);
      setChatFamily(family ? { id: family.id, name: family.name } : { id: membership.family_id, name: 'FAMILY' });
      setChatFamilyLoading(false);
    };
    refreshMembership();
    const membershipChannel = supabase.channel('mf-family-membership-watch:' + session.user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'family_memberships' }, refreshMembership)
      .subscribe();
    return () => { alive = false; supabase.removeChannel(membershipChannel); };
  }, [session?.user?.id]);

  // Load authorized chat history and subscribe to live messages for the selected room.
  useEffect(() => {
    if (!chatOpen || !supabase || !session?.user?.id) return;
    if (chatTab === 'family' && !chatFamily) {
      setChatMessages([]);
      setChatLoading(false);
      return;
    }
    let alive = true;
    const familyId = chatTab === 'family' ? chatFamily.id : null;
    const room = chatTab === 'family' ? 'family:' + familyId : 'global';
    setChatLoading(true);
    setChatError('');
    setChatMessages([]);
    const loadMessages = async () => {
      let query = supabase.from('player_chat_messages').select('id,sender_id,channel,family_id,body,created_at').eq('channel', chatTab).order('created_at', { ascending: true }).limit(100);
      query = familyId ? query.eq('family_id', familyId) : query.is('family_id', null);
      const { data, error } = await query;
      if (!alive) return;
      if (error) {
        setChatError(error.message);
        setChatMessages([]);
        setChatLoading(false);
        return;
      }
      const senderIds = [...new Set((data || []).map(item => item.sender_id))];
      let names = {};
      if (senderIds.length) {
        const { data: players } = await supabase.from('profiles').select('id,username').in('id', senderIds);
        (players || []).forEach(player => { names[player.id] = player.username; });
      }
      if (!alive) return;
      setChatMessages((data || []).map(item => ({ ...item, sender_name: names[item.sender_id] || (item.sender_id === session.user.id ? username : 'PLAYER') })));
      setChatLoading(false);
    };
    loadMessages();
    const liveChannel = supabase.channel('mf-player-chat:' + session.user.id + ':' + room)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'player_chat_messages' }, async payload => {
        const item = payload.new;
        if (!alive || item.channel !== chatTab || (familyId ? item.family_id !== familyId : item.family_id !== null)) return;
        let senderName = item.sender_id === session.user.id ? username : 'PLAYER';
        if (item.sender_id !== session.user.id) {
          const { data: player } = await supabase.from('profiles').select('username').eq('id', item.sender_id).maybeSingle();
          senderName = player?.username || senderName;
        }
        if (!alive) return;
        setChatMessages(current => current.some(message => String(message.id) === String(item.id)) ? current : [...current, { ...item, sender_name: senderName }].slice(-100));
      }).subscribe();
    return () => { alive = false; supabase.removeChannel(liveChannel); };
  }, [chatOpen, chatTab, chatFamily?.id, session?.user?.id, username]);

  const sendChatMessage = async event => {
    event?.preventDefault?.();
    const body = chatDraft.trim();
    if (!body || !session?.user?.id || chatSending) return;
    if (chatTab === 'family' && !chatFamily) {
      setChatError(fa ? 'برای ارسال پیام باید عضو یک فمیلی باشید.' : 'Join a family to send family-chat messages.');
      return;
    }
    setChatSending(true);
    setChatError('');
    const { data, error } = await supabase.from('player_chat_messages').insert({
      sender_id: session.user.id, channel: chatTab, family_id: chatTab === 'family' ? chatFamily.id : null, body
    }).select('id,sender_id,channel,family_id,body,created_at').single();
    if (error) setChatError(error.message);
    else {
      setChatDraft('');
      setChatMessages(current => current.some(message => String(message.id) === String(data.id)) ? current : [...current, { ...data, sender_name: username }].slice(-100));
    }
    setChatSending(false);
  };


  useEffect(() => { localStorage.setItem('mf-theme-mode', themeMode); }, [themeMode]);
  useEffect(() => { localStorage.setItem('mf-sound-enabled', String(soundEnabled)); }, [soundEnabled]);
  useEffect(() => {
    localStorage.setItem('mf-sound-levels', JSON.stringify(soundLevels));
    window.dispatchEvent(new CustomEvent('mf-audio-settings-change', { detail: { enabled: soundEnabled, levels: soundLevels } }));
  }, [soundEnabled, soundLevels]);
  useEffect(() => { localStorage.setItem('mf-language', language); document.documentElement.lang = language; }, [language]);

  if (!authReady || (session && accountLoading)) return <div className="auth-screen"><div className="auth-card"><h1>MAFIA FATHERS</h1><p>{fa?'در حال دریافت اطلاعات حساب…':'Loading account data…'}</p></div></div>;

  const joined = session && profile?.created_at ? new Date(profile.created_at).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US') : '—';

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
    <main className={"app game-app landscape-preview-app"+(settingsOpen?" mf-settings-is-open":"")}>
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

      <button type="button" className="mf-preview-jobs-trigger" aria-label={fa?'شغل':'Jobs'} title={fa?'شغل':'Jobs'} onClick={() => { setJobsOpen(true); setJobPreviewNotice(''); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V7M3 12h18M10 12v2h4v-2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <span>{fa?'شغل':'JOBS'}</span>
      </button>
      {jobsOpen && <div className="mf-jobs-overlay" onMouseDown={event => { if(event.target===event.currentTarget)setJobsOpen(false); }}>
        <section className="mf-jobs-modal" role="dialog" aria-modal="true" aria-labelledby="mf-jobs-title" onMouseDown={event=>event.stopPropagation()}>
          <header className="mf-settings-head mf-jobs-head">
            <div className="mf-settings-title-wrap"><span className="mf-settings-gear">▣</span><h2 id="mf-jobs-title">{fa?'شغل ها':'CAREERS'}</h2></div>
            <button type="button" className="mf-settings-close" onClick={()=>setJobsOpen(false)} aria-label={fa?'بستن':'Close'}>×</button>
          </header>
          <div className="mf-jobs-tabs" role="tablist" aria-label={fa?'دسته بندی مشاغل':'Job categories'}>
            <button type="button" role="tab" aria-selected={jobsTab==='government'} className={jobsTab==='government'?'active':''} onClick={()=>{setJobsTab('government');setJobPreviewNotice('');}}>{fa?'شغل دولتی':'GOVERNMENT'}</button>
            <button type="button" role="tab" aria-selected={jobsTab==='business'} className={jobsTab==='business'?'active':''} onClick={()=>{setJobsTab('business');setJobPreviewNotice('');}}>{fa?'فروشگاه':'BUSINESS'}</button>
            <button type="button" role="tab" aria-selected={jobsTab==='taxi'} className={jobsTab==='taxi'?'active':''} onClick={()=>{setJobsTab('taxi');setJobPreviewNotice('');}}>{fa?'تاکسی‌رانی':'TAXI SERVICE'}</button>
            <button type="button" role="tab" aria-selected={jobsTab==='illegal'} className={jobsTab==='illegal'?'active':''} onClick={()=>{setJobsTab('illegal');setJobPreviewNotice('');}}>{fa?'شغل غیرقانونی':'ILLEGAL'}</button>
          </div>
          {jobsTab==='government' ? <>
            <div className="mf-jobs-grid">
              {[
                {id:'municipal',icon:'🏛️',title:'کارمند شهرداری',salary:900},
                {id:'police',icon:'🚔',title:'کارمند پلیس',salary:800},
                {id:'hospital',icon:'🏥',title:'بیمارستان',salary:800},
                {id:'bank',icon:'🏦',title:'کارمند بانک',salary:700}
              ].map(job=><button type="button" key={job.id} className={'mf-job-card '+(selectedGovernmentJob===job.id?'selected':'')} onClick={()=>{setSelectedGovernmentJob(job.id);setJobPreviewNotice('');}} aria-pressed={selectedGovernmentJob===job.id}>
                <div className="mf-job-title-row">
                  <span className="mf-job-title-main"><span className="mf-job-card-icon">{job.icon}</span><strong>{job.title}</strong></span>
                  <span className="mf-job-salary"><span>{fa?'حقوق روزانه':'DAILY'}</span><b>$ {job.salary.toLocaleString('en-US')}</b></span>
                </div>
                <span className="mf-job-description">{fa?'امکان انتخاب شغل دوم غیردولتی':'A non-government secondary job is allowed'}</span>
                <span className="mf-job-condition">{fa?'شرط استخدام: عدم دستگیری توسط پلیس در ۳۰ روز گذشته':'Eligibility: no police arrest in the last 30 days'}</span>
              </button>)}
            </div>
            <div className="mf-jobs-action">
              <button type="button" className="mf-jobs-confirm" disabled={!selectedGovernmentJob} onClick={()=>setJobPreviewNotice(fa?'این پیش‌نمایش فقط برای بررسی ظاهر پنل است؛ ثبت استخدام در مرحله بعد فعال می‌شود.':'Visual preview only. Job registration will be enabled in a later step.')}>{fa?'انتخاب شغل':'SELECT JOB'}</button>
              {jobPreviewNotice && <p role="status">{jobPreviewNotice}</p>}
            </div>
          </> : jobsTab==='business' ? <div className="mf-business-setup">
            <div className="mf-business-types">
              <button type="button" className={'mf-business-type '+(selectedBusinessType==='store'?'selected':'')} onClick={()=>{setSelectedBusinessType('store');setJobPreviewNotice('');}} aria-pressed={selectedBusinessType==='store'}><span>🏪</span><b>{fa?'فروشگاه':'STORE'}</b></button>
              <button type="button" className={'mf-business-type '+(selectedBusinessType==='gunshop'?'selected':'')} onClick={()=>{setSelectedBusinessType('gunshop');setJobPreviewNotice('');}} aria-pressed={selectedBusinessType==='gunshop'}><span>🔫</span><b>{fa?'گان شاپ':'GUN SHOP'}</b></button>
            </div>
            {!selectedBusinessType ? <div className="mf-business-empty">{fa?'برای مشاهده شرایط و فرم درخواست، یکی از دو گزینه را انتخاب کنید.':'Choose a business type to view its requirements and application.'}</div> :
              <div className="mf-business-form">
                <div className="mf-business-requirements">
                  <b>{fa?'نیازمندی‌ها':'REQUIREMENTS'}</b>
                  <span>۱. {fa?'مغازه خالی در املاک بازیکن':'An available shop in player properties'} <em>{fa?'نیازمند استعلام':'PROPERTY CHECK'}</em></span>
                  <span>۲. {fa?'سرمایه اولیه':'Initial capital'} <strong>$ {(selectedBusinessType==='store'?25000:40000).toLocaleString('en-US')}</strong> <small>{fa?'فقط استعلام موجودی':'Balance check only'}</small></span>
                  <span>۳. {fa?'هزینه مجوز':'License fee'} <strong>$ {(selectedBusinessType==='store'?1000:5000).toLocaleString('en-US')}</strong> <small>{fa?'پس از تأیید از حساب کسر می‌شود':'Deducted after approval'}</small></span>
                </div>
                <div className="mf-business-fields">
                  <label>{fa?(selectedBusinessType==='store'?'نام فروشگاه':'نام گان شاپ'):(selectedBusinessType==='store'?'Store name':'Gun shop name')}
                    <input value={selectedBusinessType==='store'?storeBusinessName:gunShopBusinessName} onChange={e=>selectedBusinessType==='store'?setStoreBusinessName(e.target.value):setGunShopBusinessName(e.target.value)} maxLength={32} placeholder={fa?'نام کسب‌وکار را وارد کنید':'Enter business name'}/>
                  </label>
                  {selectedBusinessType==='store' && <label>{fa?'صنف فروشگاه':'Store category'}
                    <select value={storeBusinessCategory} onChange={e=>setStoreBusinessCategory(e.target.value)}>
                      {['فروشگاه موبایل','جواهرات','لوازم خانگی','مواد غذایی','قطعات خودرو'].map(x=><option key={x} value={x}>{x}</option>)}
                    </select>
                  </label>}
                </div>
                <label className="mf-business-accept"><input type="checkbox" checked={selectedBusinessType==='store'?storeRequirementsAccepted:gunShopRequirementsAccepted} onChange={e=>selectedBusinessType==='store'?setStoreRequirementsAccepted(e.target.checked):setGunShopRequirementsAccepted(e.target.checked)}/><span>{fa?'موارد و شرایط بالا را قبول دارم':'I accept the requirements above'}</span></label>
                {selectedBusinessType==='gunshop' && <div className="mf-gunshop-warning"><b>{fa?'تفاوت گان شاپ با بازار سیاه':'GUN SHOP TRACEABILITY'}</b><span>{fa?'اسلحه‌های گان شاپ کددار و قابل رهگیری هستند؛ در صورت سرقت با این اسلحه‌ها، احتمال دستگیری ۲ برابر می‌شود.':'Gun shop weapons are serial-coded and traceable. Theft committed with these weapons doubles the arrest chance.'}</span></div>}
                <div className="mf-business-action"><button type="button" className="mf-jobs-confirm" disabled={!((selectedBusinessType==='store'?storeBusinessName:gunShopBusinessName).trim()) || !(selectedBusinessType==='store'?storeRequirementsAccepted:gunShopRequirementsAccepted)} onClick={()=>setJobPreviewNotice(fa?'در این مرحله فقط پیش‌نمایش فرم است؛ استعلام مغازه و موجودی و ثبت نهایی پس از اتصال به سیستم املاک و حساب انجام می‌شود.':'Preview only. Property and balance checks, fee deduction, and final registration require backend integration.')}>{fa?'تأیید نهایی':'FINAL CONFIRMATION'}</button></div>
              </div>}
            {jobPreviewNotice && <p className="mf-business-notice" role="status">{jobPreviewNotice}</p>}
          </div> : jobsTab==='taxi' ? <div className="mf-taxi-setup">
            <div className="mf-taxi-company-field">
              <label htmlFor="mf-taxi-company-name">{fa?'نام شرکت تاکسی‌رانی':'TAXI COMPANY NAME'}</label>
              <input id="mf-taxi-company-name" value={taxiCompanyName} onChange={e=>setTaxiCompanyName(e.target.value)} maxLength={32} placeholder={fa?'نام شرکت خود را وارد کنید':'Enter your taxi company name'}/>
            </div>
            <div className="mf-taxi-requirements">
              <b>{fa?'نیازمندی‌ها':'REQUIREMENTS'}</b>
              <span><i>🏢</i>{fa?'یک واحد در سازه تاکسی':'One unit in the taxi building'}</span>
              <span><i>💵</i>{fa?'هزینه مجوز:':'License fee:'} <strong>$ 1,000</strong></span>
              <span><i>🚕</i>{fa?'حداقل ۵ خودرو در املاک شما':'At least 5 vehicles in your properties'}</span>
            </div>
            <label className="mf-taxi-accept"><input type="checkbox" checked={taxiRequirementsAccepted} onChange={e=>setTaxiRequirementsAccepted(e.target.checked)}/><span>{fa?'موارد و شرایط بالا را قبول دارم':'I accept the requirements above'}</span></label>
            <div className="mf-taxi-action">
              <button type="button" className="mf-jobs-confirm" disabled={!taxiCompanyName.trim() || !taxiRequirementsAccepted} onClick={()=>setJobPreviewNotice(fa?'فرم آماده است؛ بررسی املاک، تعداد خودروها و کسر هزینه مجوز پس از اتصال به سیستم بازی فعال می‌شود.':'Application is ready. Property, vehicle and license-fee checks will activate after game-system integration.')}>{fa?'تأیید شغل':'CONFIRM JOB'}</button>
            </div>
            {jobPreviewNotice && <p className="mf-business-notice" role="status">{jobPreviewNotice}</p>}
          </div> : <div className="mf-illegal-setup">
            <div className="mf-illegal-types" role="group" aria-label={fa?'انتخاب شغل غیرقانونی':'Choose illegal job'}>
              {[
                {id:'thief',title:fa?'سارق':'THIEF',image:'/illegal-job-thief.webp'},
                {id:'weapons',title:fa?'فروش اسلحه':'ARMS DEALER',image:'/illegal-job-weapons.webp'},
                {id:'drugs',title:fa?'قاچاق مواد مخدر':'DRUG TRAFFICKER',image:'/illegal-job-drugs.webp'}
              ].map(job=><button type="button" key={job.id} className={'mf-illegal-type '+(selectedIllegalJob===job.id?'selected':'')} onClick={()=>{setSelectedIllegalJob(job.id);setJobPreviewNotice('');}} aria-pressed={selectedIllegalJob===job.id}>
                <img src={job.image} alt="" loading="lazy"/><b>{job.title}</b>
              </button>)}
            </div>
            <div className="mf-illegal-details">
              <div className="mf-illegal-rules">
                <b>{fa?'قوانین شغل':'JOB RULES'}</b>
                <span>۱. {fa?'عضویت فقط در فمیلی‌های غیرقانونی':'Membership is limited to illegal families'}</span>
                <span>۲. {fa?'در صورت داشتن شغل دولتی، با اولین دستگیری توسط پلیس از شغل دولتی اخراج می‌شوید.':'If you hold a government job, your first police arrest will result in dismissal from that job.'}</span>
                <small>{fa?'با رسیدن به سطح بالاتر، مأموریت‌های سطوح قبلی نیز قابل انجام هستند و پاداش بر اساس نوع مأموریت محاسبه می‌شود.':'Higher levels retain access to all previous-level tasks; rewards are based on the task performed.'}</small>
              </div>
              <div className="mf-illegal-levels">
                {(
                  selectedIllegalJob==='thief' ? [
                    {level:1,name:fa?'جیب‌بری':'PICKPOCKETING',risk:20,reward:500,unit:fa?'هر سرقت':'per theft'},
                    {level:2,name:fa?'سرقت از خانه':'HOUSE BURGLARY',risk:40,reward:5000,unit:fa?'هر سرقت':'per theft'},
                    {level:3,name:fa?'سرقت از بانک':'BANK ROBBERY',risk:70,reward:2000,unit:fa?'هر سرقت':'per theft'}
                  ] : selectedIllegalJob==='weapons' ? [
                    {level:1,name:fa?'فروش تکی':'INDIVIDUAL SALE',risk:20,reward:1500,unit:fa?'هر تسک':'per task'},
                    {level:2,name:fa?'پخش اسلحه':'WEAPON DISTRIBUTION',risk:40,reward:15000,unit:fa?'هر تسک':'per task'},
                    {level:3,name:fa?'صادرات اسلحه':'WEAPON EXPORT',risk:50,reward:30000,unit:fa?'هر تسک':'per task'}
                  ] : [
                    {level:1,name:fa?'ساقی محلی':'LOCAL DEALER',risk:20,reward:500,unit:fa?'هر قاچاق':'per operation'},
                    {level:2,name:fa?'پخش شهری':'CITY DISTRIBUTION',risk:30,reward:5000,unit:fa?'هر قاچاق':'per operation'},
                    {level:3,name:fa?'لابراتوار':'LABORATORY',risk:10,reward:25000,unit:fa?'هر قاچاق':'per operation'}
                  ]
                ).map(task=><article className="mf-illegal-level" key={task.level}>
                  <div className="mf-illegal-level-head"><b>{fa?'لول':'LEVEL'} {task.level}</b><strong>{task.name}</strong></div>
                  <div className="mf-illegal-metrics"><span>{fa?'ریسک دستگیری':'ARREST RISK'} <b>{task.risk}٪</b></span><span>{fa?'پاداش':'REWARD'} <b>$ {task.reward.toLocaleString('en-US')}</b></span></div>
                  <small>{task.unit}</small>
                </article>)}
              </div>
            </div>
            <label className="mf-illegal-accept"><input type="checkbox" checked={illegalRequirementsAccepted} onChange={e=>setIllegalRequirementsAccepted(e.target.checked)}/><span>{fa?'موارد و قوانین بالا را قبول دارم':'I accept the rules and requirements above'}</span></label>
            <div className="mf-illegal-action"><button type="button" className="mf-jobs-confirm" disabled={!illegalRequirementsAccepted} onClick={()=>setJobPreviewNotice(fa?'درخواست شغل آماده است؛ ثبت عضویت فمیلی و شغل پس از اتصال به سیستم بازی فعال می‌شود.':'Application ready. Family membership and job registration require game-system integration.')}>{fa?'تأیید':'CONFIRM'}</button></div>
            {jobPreviewNotice && <p className="mf-business-notice" role="status">{jobPreviewNotice}</p>}
          </div>}
          <div className="mf-settings-version">MF · v1.0.0</div>
        </section>
      </div>}
      <button type="button" className="mf-preview-settings-trigger" aria-label={fa?'تنظیمات':'Settings'} title={fa?'تنظیمات':'Settings'} onClick={() => setSettingsOpen(true)}>⚙</button>
      <button type="button" className="mf-preview-chat-trigger" aria-label={fa?'چت بازیکنان':'Player chat'} title={fa?'چت بازیکنان':'Player chat'} onClick={() => { if (session) setChatOpen(true); else setLoginOpen(true); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3.5 2v-5.1A7.5 7.5 0 1 1 20 11.5Z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>
      </button>
      {chatOpen && <div className="mf-chat-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setChatOpen(false); }}>
        <section className="mf-chat-panel" role="dialog" aria-modal="true" aria-labelledby="mf-chat-title" onMouseDown={event => event.stopPropagation()}>
          <header className="mf-chat-head"><div><small>MAFIA FATHERS · LIVE</small><h2 id="mf-chat-title">{fa ? 'چت بازیکنان' : 'PLAYER CHAT'}</h2></div><button type="button" onClick={() => setChatOpen(false)} aria-label={fa?'بستن چت':'Close chat'}>×</button></header>
          <div className="mf-chat-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={chatTab === 'family'} className={chatTab === 'family' ? 'active' : ''} onClick={() => setChatTab('family')}>👨‍👩‍👧 {fa ? 'فمیلی' : 'FAMILY'}</button>
            <button type="button" role="tab" aria-selected={chatTab === 'global'} className={chatTab === 'global' ? 'active' : ''} onClick={() => setChatTab('global')}>🌐 {fa ? 'گلوبال' : 'GLOBAL'}</button>
          </div>
          {chatTab === 'family' && <div className="mf-chat-room-label">{chatFamilyLoading ? (fa?'در حال بررسی عضویت…':'Checking membership…') : chatFamily ? (fa ? 'گفت‌وگوی خانواده: ' : 'Family room: ') + chatFamily.name : (fa ? 'برای ورود به چت فمیلی باید عضو یک فمیلی باشید.' : 'Join a family to access family chat.')}</div>}
          <div className="mf-chat-messages" aria-live="polite">
            {chatLoading ? <p className="mf-chat-empty">{fa?'در حال دریافت پیام‌ها…':'Loading messages…'}</p>
              : chatTab === 'family' && !chatFamily ? <p className="mf-chat-empty">{fa?'هنوز عضو هیچ فمیلی نیستید. پس از عضویت، گفت‌وگوی خانواده اینجا نمایش داده می‌شود.':'You are not in a family yet. Join one to unlock this room.'}</p>
              : chatMessages.length === 0 ? <p className="mf-chat-empty">{fa?'هنوز پیامی ارسال نشده؛ اولین پیام را تو بفرست!':'No messages yet. Start the conversation!'}</p>
              : chatMessages.map(message => <article className={'mf-chat-message '+(message.sender_id === session?.user?.id ? 'mine' : '')} key={message.id}>
                  <div className="mf-chat-message-meta"><b>{message.sender_id === session?.user?.id ? (fa?'شما':'YOU') : message.sender_name}</b><time>{new Date(message.created_at).toLocaleTimeString(fa?'fa-IR':'en-US',{hour:'2-digit',minute:'2-digit'})}</time></div><p>{message.body}</p>
                </article>)}
          </div>
          {chatError && <p className="mf-chat-error">{chatError}</p>}
          <form className="mf-chat-composer" onSubmit={sendChatMessage}>
            <input value={chatDraft} onChange={event => setChatDraft(event.target.value)} maxLength={1000} placeholder={fa?'پیامت را بنویس…':'Write a message…'} disabled={chatSending || (chatTab === 'family' && (!chatFamily || chatFamilyLoading))}/>
            <button type="submit" disabled={!chatDraft.trim() || chatSending || (chatTab === 'family' && (!chatFamily || chatFamilyLoading))} aria-label={fa?'ارسال پیام':'Send message'}>{chatSending?'…':'➤'}</button>
          </form>
        </section>
      </div>}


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
