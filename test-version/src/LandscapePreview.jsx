import { useEffect, useState } from 'react';
import ThreeCityPreview from './ThreeCityPreview.jsx';

const readLevels = () => {
  try { return { master:70, city:60, music:80, ...JSON.parse(localStorage.getItem('mf-sound-levels') || '{}') }; }
  catch { return { master:70, city:60, music:80 }; }
};
const iranNight = () => {
  const hour = Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
  return hour >= 19 || hour < 6;
};

function JobCategoryList({fa,selected,onSelect}) {
  const categories=[
    ['government','🏛',fa?'شغل دولتی':'GOVERNMENT',fa?'مشاغل و فرصت‌های استخدامی بخش دولتی.':'Government careers and employment opportunities.'],
    ['store','🏪',fa?'فروشگاه':'STORE',fa?'ثبت و مدیریت کسب‌وکار فروشگاهی.':'Register and manage a retail business.'],
    ['taxi','🚕',fa?'تاکسی‌رانی':'TAXI',fa?'فعالیت در شرکت تاکسی‌رانی و مدیریت سرویس‌ها.':'Join a taxi company and manage taxi services.'],
    ['real-estate','🏢',fa?'مشاور املاک':'REAL ESTATE',fa?'فعالیت در خرید، فروش و معرفی املاک.':'Work in property sales and real estate brokerage.'],
    ['dealer','🚗',fa?'نمایشگاه خودرو':'CAR DEALERSHIP',fa?'راه‌اندازی و مدیریت نمایشگاه وسایل نقلیه.':'Open and manage a vehicle dealership.'],
    ['illegal','🕶',fa?'شغل‌های غیرقانونی':'ILLEGAL CAREERS',fa?'مشاغل غیرقانونی با شرایط و محدودیت‌های ویژه.':'Illegal careers with special requirements and restrictions.']
  ];
  const active=categories.find(item=>item[0]===selected)||categories[0];
  return <div className="mf-job-browser" dir={fa?'rtl':'ltr'}>
    <div className="mf-job-tab-list" role="tablist" aria-label={fa?'دسته‌های شغلی':'Job categories'}>
      {categories.map(([id,icon,label])=><button type="button" role="tab" aria-selected={selected===id} key={id} className={selected===id?'active':''} onClick={()=>onSelect(id)}><span>{icon}</span><b>{label}</b></button>)}
    </div>
    <section className="mf-job-tab-panel" role="tabpanel">
      <div className="mf-job-panel-heading"><span>{active[1]}</span><div><h4>{active[2]}</h4><p>{active[3]}</p></div></div>
      <div className="mf-job-panel-note">{fa?'برای مشاهده شرایط، مدارک موردنیاز و مراحل ثبت‌نام این شغل، جزئیات همین بخش در ادامه تکمیل می‌شود.':'Requirements, eligibility and registration steps for this career will be displayed in this section.'}</div>
    </section>
  </div>;
}

export default function LandscapePreview() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState('profile');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState('global');
  const [chatDraft, setChatDraft] = useState('');
  const [previewMessages, setPreviewMessages] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [managementOpen, setManagementOpen] = useState(false);
  const [managementView, setManagementView] = useState('home');
  const [jobTab, setJobTab] = useState(0);
  const [selectedJobCategory, setSelectedJobCategory] = useState('');
  const [playerJobs] = useState([]);
  const [ownedProperties] = useState([]);
  const [ownedVehicles] = useState([]);
  const [previewCash,setPreviewCash]=useState(()=>Number(localStorage.getItem('mf-preview-cash')||25000));
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('mf-theme-mode') || 'auto');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('mf-sound-enabled') !== 'false');
  const [soundLevels, setSoundLevels] = useState(readLevels);
  const [language, setLanguage] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const fa = language === 'fa';

  useEffect(() => { localStorage.setItem('mf-theme-mode', themeMode); }, [themeMode]);
  useEffect(() => { localStorage.setItem('mf-sound-enabled', String(soundEnabled)); }, [soundEnabled]);
  useEffect(() => {
    localStorage.setItem('mf-sound-levels', JSON.stringify(soundLevels));
    window.dispatchEvent(new CustomEvent('mf-audio-settings-change', { detail: { enabled: soundEnabled, levels: soundLevels } }));
  }, [soundEnabled, soundLevels]);
  useEffect(() => { localStorage.setItem('mf-language', language); document.documentElement.lang = language; }, [language]);
  useEffect(() => { localStorage.setItem('mf-preview-cash',String(previewCash)); },[previewCash]);
  return (
    <main className={`app game-app landscape-preview-app ${(profileOpen || chatOpen || settingsOpen || managementOpen) ? 'has-open-panel' : ''}`}>
      <section className="content-grid city-screen">
        <div className="city-panel map-full-panel">
          <div className="panel-heading map-heading" style={{ position: 'absolute', zIndex: 100, pointerEvents: 'auto' }}>
            <div><p className="eyebrow">RENDERER COMPARISON</p><h2>Little Italy District</h2></div>
            <span className="district-tag">THREE.JS 3D WORLD</span>
          </div>
          <div className="landscape-renderer-viewport">
            <ThreeCityPreview key="three-renderer" themeMode={themeMode} />
          </div>
          <div className="mf-game-hud mf-preview-game-hud">
            <div className="mf-profile-hud-card">
              <button type="button" className="mf-player-card profile-island-trigger" onClick={() => { setProfileTab('profile'); setProfileOpen(true); }}>
                <span className="mf-player-avatar">D</span>
                <span className="mf-player-info"><b>PREVIEW PLAYER</b><small>INDEPENDENT · DON</small><span className="mf-level-line"><strong>PROGRESS</strong><i><em style={{width:'68%'}}/></i><small>68%</small></span></span>
              </button>
              <button className="mf-profile-settings" aria-label="Profile settings" onClick={() => { setProfileTab('profile'); setProfileOpen(true); }}>♙</button>
            </div>
            <div className="mf-resource-bar">
              <div className="mf-resource cash"><span className="mf-resource-icon">💵</span><span><small>CASH</small><b>$ {previewCash.toLocaleString('en-US')}</b></span></div>
              <div className="mf-resource respect"><span className="mf-resource-icon">⭐</span><span><small>RESPECT</small><b>1,250</b></span></div>
              <div className="mf-resource income"><span className="mf-resource-icon">📈</span><span><small>INCOME / H</small><b>$ 450</b></span></div>
            </div>
          </div>
          {profileOpen && <div className="mf-modal-overlay mf-preview-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setProfileOpen(false); }}>
            <section className="mf-profile-modal mf-preview-profile-modal" role="dialog" aria-modal="true">
              <header className="mf-modal-head"><div><p className="eyebrow">MAFIA FATHERS · PLAYER</p><h2>PLAYER PROFILE</h2></div><button onClick={() => setProfileOpen(false)}>×</button></header>
              <div className="mf-modal-tabs"><button className={profileTab === 'profile' ? 'active' : ''} onClick={() => setProfileTab('profile')}>PROFILE</button><button className={profileTab === 'social' ? 'active' : ''} onClick={() => setProfileTab('social')}>SOCIAL</button></div>
              {profileTab === 'profile' ? <div className="mf-preview-profile-content">
                <div className="mf-profile-stats-grid"><div className="mf-profile-stat"><small>BALANCE</small><b>$ 25,000</b></div><div className="mf-profile-stat"><small>TOTAL NET WORTH</small><b>$ 42,500</b></div><div className="mf-profile-stat"><small>HOURLY INCOME</small><b>$ 450</b></div><div className="mf-profile-stat"><small>IN-GAME ADDRESS</small><b>LITTLE ITALY</b></div></div>
                <div className="mf-list-row"><b>JOINED THE CITY</b><span>DEC 2026</span></div>
                <div className="mf-list-row"><b>ACCOUNT SETTINGS</b><span>PROFILE · CONNECTIONS</span></div>
              </div> : <div className="mf-preview-profile-content"><div className="mf-list-row"><b>FRIENDS</b><span>0</span></div><div className="mf-list-row"><b>FAMILY</b><span>INDEPENDENT</span></div><div className="mf-list-row"><b>FRIEND REQUESTS</b><span>0 PENDING</span></div></div>}
            </section>
          </div>}
          <aside className={'mf-chat-drawer '+(chatOpen ? 'is-open' : '')} aria-hidden={!chatOpen}>
            <header className="mf-modal-head"><div><p className="eyebrow">MAFIA FATHERS · PREVIEW</p><h2>CHAT</h2></div><button onClick={() => setChatOpen(false)}>×</button></header>
            <div className="mf-modal-tabs"><button className={chatTab === 'global' ? 'active' : ''} onClick={() => setChatTab('global')}>GLOBAL</button><button className={chatTab === 'family' ? 'active' : ''} onClick={() => setChatTab('family')}>FAMILY</button></div>
            <div className="mf-chat-messages">{previewMessages.filter(m => chatTab === 'global' || m.family).map((m,i) => <article className="mf-chat-message mine" key={i}><b>PREVIEW PLAYER</b><p>{m.text}</p></article>)}{!previewMessages.length && <p className="mf-empty">Preview mode — chat messages are not connected to the live service.</p>}</div>
            <form className="mf-chat-compose" onSubmit={e => { e.preventDefault(); if (chatDraft.trim()) { setPreviewMessages(v => [...v, {text:chatDraft.trim(),family:chatTab === 'family'}]); setChatDraft(''); } }}><input value={chatDraft} onChange={e => setChatDraft(e.target.value)} placeholder="Write a preview message…"/><button disabled={!chatDraft.trim()}>SEND</button></form>
          </aside>
        </div>
      </section>

      <button type="button" className="mf-management-launcher" onClick={() => { setManagementView('home'); setManagementOpen(true); }}><span className="mf-management-launcher-icon">☷</span><span>{fa?'مدیریت':'MANAGEMENT'}</span></button>
      <div className="mf-preview-side-actions">
        <button type="button" className="mf-preview-chat-trigger" aria-label={fa?'گفتگو':'Chat'} title={fa?'گفتگو':'Chat'} onClick={() => setChatOpen(v => !v)}>✉</button>
        <button type="button" className="mf-preview-settings-trigger" aria-label={fa?'تنظیمات':'Settings'} title={fa?'تنظیمات':'Settings'} onClick={() => setSettingsOpen(true)}>⚙</button>
      </div>


      {managementOpen && <div className="mf-management-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setManagementOpen(false); }}>
        <section className="mf-management-modal" role="dialog" aria-modal="true" aria-label={fa?'پنل مدیریت':'Management'}>
          <header className="mf-management-head"><div><p className="eyebrow">MAFIA FATHERS</p><h2>{fa?'مدیریت':'MANAGEMENT'}</h2></div><button type="button" onClick={() => setManagementOpen(false)}>×</button></header>
          {managementView === 'home' ? <div className="mf-management-home">
            <button type="button" className="mf-management-tile" onClick={() => { setManagementView('jobs'); setJobTab(0); setSelectedJobCategory('government'); }}><span className="mf-management-tile-icon">♟</span><b>{fa?'شغل من':'MY JOB'}</b><small>{fa?'مدیریت و ثبت مشاغل':'Manage and register jobs'}</small></button>
            <button type="button" className="mf-management-tile" onClick={() => setManagementView('properties')}><span className="mf-management-tile-icon">⌂</span><b>{fa?'املاک من':'MY PROPERTIES'}</b><small>{fa?'مشاهده دارایی‌های ملکی':'Your real estate assets'}</small></button>
            <button type="button" className="mf-management-tile" onClick={() => setManagementView('parking')}><span className="mf-management-tile-icon">🚘</span><b>{fa?'پارکینگ من':'MY PARKING'}</b><small>{fa?'مدیریت وسایل نقلیه':'Your vehicles'}</small></button>
          </div> : <>
            <button type="button" className="mf-management-back" onClick={() => { setManagementView('home'); setSelectedJobCategory(''); }}>‹ {fa?'بازگشت به مدیریت':'BACK TO MANAGEMENT'}</button>
            {managementView === 'jobs' && <div className="mf-management-content">
              <div className="mf-management-section-title"><span>♟</span><div><h3>{fa?'شغل من':'MY JOB'}</h3><p>{fa?'مدیریت شغل‌های فعال بازیکن':'Manage your active careers'}</p></div></div>
              {playerJobs.length > 0 ? <><div className="mf-management-job-tabs">{playerJobs.slice(0,2).map((job,i)=><button type="button" key={i} className={jobTab===i?'active':''} onClick={()=>setJobTab(i)}>{fa?'مدیریت شغل '+(i+1):'JOB '+(i+1)}</button>)}{playerJobs.length<2 && <button type="button" className={jobTab===1?'active':''} onClick={()=>{setJobTab(1);setSelectedJobCategory('government');}}>＋</button>}</div>{jobTab<playerJobs.length ? <div className="mf-management-empty"><span>♟</span><b>{playerJobs[jobTab]?.name}</b><p>{fa?'اطلاعات و مدیریت این شغل':'Career details and controls'}</p></div> : <JobCategoryList fa={fa} selected={selectedJobCategory} onSelect={setSelectedJobCategory}/>}</> : <><div className="mf-management-empty compact"><span>♟</span><b>{fa?'هنوز شغلی ثبت نکرده‌اید':'NO ACTIVE JOB'}</b><p>{fa?'برای شروع، یکی از دسته‌های شغلی را انتخاب کنید.':'Choose a career category to get started.'}</p></div><JobCategoryList fa={fa} selected={selectedJobCategory} onSelect={setSelectedJobCategory}/></>}
            </div>}
            {managementView === 'properties' && <div className="mf-management-content"><div className="mf-management-section-title"><span>⌂</span><div><h3>{fa?'املاک من':'MY PROPERTIES'}</h3><p>{fa?'تمام املاک متعلق به بازیکن':'All properties owned by this player'}</p></div></div>
              {ownedProperties.length ? ownedProperties.map((p,i)=><article className="mf-asset-card" key={p.id||i}><div className="mf-asset-image">{p.image?<img src={p.image} alt="Property"/>:'⌂'}</div><div className="mf-asset-info"><b>{p.name}</b><small>{p.type} · {p.address}</small><small>{fa?'طبقه':'Floor'} {p.floor} · {fa?'پلاک':'Unit'} {p.unit}</small><div className="mf-asset-values"><span>{fa?'زمان خرید':'Purchase'}: {p.purchasePrice}</span><span>{fa?'ارزش فعلی':'Current'}: {p.currentValue}</span></div><button type="button" disabled>{fa?'فروش (به‌زودی)':'SELL (COMING SOON)'}</button></div></article>) : <div className="mf-management-empty"><span>⌂</span><b>{fa?'ملکی برای نمایش وجود ندارد':'NO PROPERTIES YET'}</b><p>{fa?'پس از خرید ملک، تصویر، آدرس، طبقه، پلاک و ارزش آن در این بخش نمایش داده می‌شود.':'Purchased properties will appear here with location, floor, unit and value details.'}</p></div>}
            </div>}
            {managementView === 'parking' && <div className="mf-management-content"><div className="mf-management-section-title"><span>🚘</span><div><h3>{fa?'پارکینگ من':'MY PARKING'}</h3><p>{fa?'وسایل نقلیه متعلق به بازیکن':'Vehicles owned by this player'}</p></div></div>
              {ownedVehicles.length ? ownedVehicles.map((v,i)=><article className="mf-asset-card" key={v.id||i}><div className="mf-asset-image">{v.image?<img src={v.image} alt={v.model}/>:'🚘'}</div><div className="mf-asset-info"><b>{v.model}</b><small>{fa?'نوع وسیله':'Vehicle type'}: {v.type}</small><div className="mf-asset-values"><span>{fa?'زمان خرید':'Purchase'}: {v.purchasePrice}</span><span>{fa?'ارزش فعلی':'Current'}: {v.currentValue}</span></div><button type="button" disabled>{fa?'فروش (به‌زودی)':'SELL (COMING SOON)'}</button></div></article>) : <div className="mf-management-empty"><span>🚘</span><b>{fa?'وسیله نقلیه‌ای در پارکینگ نیست':'NO VEHICLES YET'}</b><p>{fa?'پس از خرید خودرو یا موتور، تصویر، مدل، نوع و ارزش آن در این بخش نمایش داده می‌شود.':'Purchased cars and motorcycles will appear here with purchase and current values.'}</p></div>}
            </div>}
          </>}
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
