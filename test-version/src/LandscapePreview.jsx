import { useEffect, useState } from 'react';
import { CityMap } from './App.jsx';
import ThreeCityPreview from './ThreeCityPreview.jsx';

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
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState('family');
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

  return (
    <main className="app game-app landscape-preview-app">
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

      <section className="mf-preview-player-hud" aria-label={fa?'اطلاعات بازیکن':'Player information'}>
        <div className="mf-preview-profile-card">
          <div className="mf-preview-avatar" aria-hidden="true">
            <span className="mf-preview-avatar-placeholder">👤</span>
          </div>
          <div className="mf-preview-profile-info">
            <strong>{fa?'نام بازیکن':'PLAYER NAME'}</strong>
            <div className="mf-preview-profile-meta">
              <span>{fa?'نام فمیلی':'FAMILY NAME'}</span>
              <i>·</i>
              <span>{fa?'شغل':'JOB'}</span>
            </div>
          </div>
        </div>
        <div className="mf-preview-stat-card mf-preview-money-card">
          <span className="mf-preview-stat-icon" aria-hidden="true">🪙</span>
          <strong>0</strong>
          <button type="button" aria-label={fa?'افزودن پول':'Add money'} title={fa?'افزودن':'Add'}>+</button>
        </div>
        <div className="mf-preview-stat-card mf-preview-credit-card">
          <span className="mf-preview-stat-icon" aria-hidden="true">💎</span>
          <strong>0</strong>
          <button type="button" aria-label={fa?'افزودن اعتبار':'Add credit'} title={fa?'افزودن':'Add'}>+</button>
        </div>
        <div className="mf-preview-stat-card mf-preview-income-card">
          <span className="mf-preview-stat-icon" aria-hidden="true">💰</span>
          <strong>0</strong>
          <button type="button" aria-label={fa?'افزودن درآمد روزانه':'Add daily income'} title={fa?'افزودن':'Add'}>+</button>
        </div>
      </section>

      <div className="mf-preview-quick-actions">
        <button type="button" className="mf-preview-action mf-preview-chat-trigger" aria-label={fa?'چت':'Chat'} title={fa?'چت':'Chat'} onClick={() => setChatOpen(v => !v)}><span>✉</span></button>
        <button type="button" className="mf-preview-action mf-preview-settings-trigger" aria-label={fa?'تنظیمات':'Settings'} title={fa?'تنظیمات':'Settings'} onClick={() => setSettingsOpen(true)}><span>⚙</span></button>
      </div>

      {chatOpen && <aside className="mf-preview-chat-drawer" role="dialog" aria-modal="false" aria-label={fa?'پنل چت':'Chat panel'}>
        <header className="mf-preview-chat-head">
          <div><small>NEXORA CITY · LIVE</small><h2>{fa?'گفت‌وگو':'CHAT'}</h2></div>
          <button type="button" onClick={() => setChatOpen(false)} aria-label={fa?'بستن':'Close'}>×</button>
        </header>
        <div className="mf-preview-chat-tabs">
          <button type="button" className={chatTab==='family'?'active':''} onClick={() => setChatTab('family')}>{fa?'چت فمیلی':'FAMILY CHAT'}</button>
          <button type="button" className={chatTab==='global'?'active':''} onClick={() => setChatTab('global')}>{fa?'چت گلوبال':'GLOBAL CHAT'}</button>
        </div>
        <div className="mf-preview-chat-messages">
          <p className="mf-preview-chat-unavailable">{fa?'این نسخه پیش‌نمایش به سرور و حساب بازیکن متصل نیست. چت واقعی پس از اتصال نسخه آنلاین فعال می‌شود.':'This preview is not connected to player accounts or the live chat server. Live chat becomes available in the connected game build.'}</p>
        </div>
        <form className="mf-preview-chat-compose" onSubmit={e=>e.preventDefault()}>
          <input disabled placeholder={fa?'چت در پیش‌نمایش غیرفعال است':'Chat unavailable in preview'} />
          <button type="submit" disabled>{fa?'ارسال':'SEND'}</button>
        </form>
      </aside>}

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
