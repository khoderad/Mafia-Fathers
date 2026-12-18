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
  const [managementOpen, setManagementOpen] = useState(false);
  const [myPropertiesOpen, setMyPropertiesOpen] = useState(false);
  const [myParkingOpen, setMyParkingOpen] = useState(false);
  const [myJobOpen, setMyJobOpen] = useState(false);
  const [jobTab, setJobTab] = useState('government');
  const [selectedGovernmentJob, setSelectedGovernmentJob] = useState('');
  const [jobTermsAccepted, setJobTermsAccepted] = useState(false);
  const [registeredGovernmentJob, setRegisteredGovernmentJob] = useState(() => localStorage.getItem('mf-government-job') || '');
  const [vehicleAction, setVehicleAction] = useState(null);
  const [vehicleRecipient, setVehicleRecipient] = useState('');
  const [propertyAction, setPropertyAction] = useState(null);
  const [transferUsername, setTransferUsername] = useState('');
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

      <section className="mf-preview-player-hud" aria-label={fa?'اطلاعات بازیکن و دارایی‌ها':'Player and resources'}>
        <div className="mf-preview-profile-card">
          <div className="mf-preview-avatar" aria-hidden="true">
            <svg viewBox="0 0 100 100" role="img">
              <defs>
                <linearGradient id="mfAvatarBg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#80d8ff"/><stop offset="1" stopColor="#07508e"/></linearGradient>
                <linearGradient id="mfSkin" x1="0" y1="0" x2="0.8" y2="1"><stop stopColor="#f4c49b"/><stop offset="1" stopColor="#a85d3e"/></linearGradient>
              </defs>
              <circle cx="50" cy="50" r="49" fill="url(#mfAvatarBg)"/>
              <path d="M12 100c4-21 17-31 38-31s34 10 38 31" fill="#17283c"/>
              <path d="M31 39c0-19 9-29 20-29 15 0 23 12 21 31l-5 23c-4 9-11 14-18 14S35 69 32 58z" fill="url(#mfSkin)"/>
              <path d="M27 43C21 18 39 5 54 7c19 1 27 17 20 39l-5-13-8-10c-9 8-20 10-34 9z" fill="#151a20"/>
              <path d="M30 46c5-7 14-8 22-4 7-5 17-4 21 3l-3 11c-6 2-12 1-18-3-7 4-14 5-21 1z" fill="#171c24"/>
              <path d="M31 59c3 17 12 25 20 25 10 0 18-9 21-25-7 6-14 8-21 7-7 1-14-1-20-7z" fill="#25252a"/>
              <path d="M34 46h16l-2 10H35zM53 46h15l-1 10H54z" fill="#080e18" stroke="#90cfff" strokeWidth="2"/>
              <path d="M49 49h5" stroke="#9bdcff" strokeWidth="3"/>
              <path d="M43 69c5 4 11 4 16 0" fill="none" stroke="#e9b18a" strokeWidth="2"/>
            </svg>
          </div>
          <div className="mf-preview-profile-info" dir="ltr">
            <div className="mf-preview-profile-top">
              <strong>MOHAMMAD</strong>
              <span className="mf-preview-player-level">1</span>
            </div>
            <div className="mf-preview-profile-meta">
              <span>FAMILY NAME</span><i> - </i><span>JOB TITLE</span>
            </div>
          </div>
        </div>
        <div className="mf-preview-stat-card mf-preview-money-card">
          <span className="mf-preview-stat-icon mf-coin-icon" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ffca36" stroke="#fff0a0" strokeWidth="2"/><circle cx="20" cy="20" r="12" fill="none" stroke="#d88a08" strokeWidth="2"/><path d="m20 9 3.2 7 7.5.8-5.6 5 1.6 7.3-6.7-3.8-6.7 3.8 1.6-7.3-5.6-5 7.5-.8z" fill="#fff3a1" stroke="#d88a08" strokeWidth="1"/></svg></span>
          <strong>125,750</strong>
          <button type="button" aria-label={fa?'افزودن پول':'Add money'} title={fa?'افزودن':'Add'}>+</button>
        </div>
        <div className="mf-preview-stat-card mf-preview-credit-card">
          <span className="mf-preview-stat-icon mf-gem-icon" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M10 4h20l8 11-18 22L2 15z" fill="#9e32ff" stroke="#e9b8ff" strokeWidth="2"/><path d="M10 4 2 15h36L30 4z" fill="#d78cff"/><path d="m10 4 10 33L2 15z" fill="#7422d5"/><path d="m30 4-10 33 18-22z" fill="#c85bff"/></svg></span>
          <strong>2,850</strong>
          <button type="button" aria-label={fa?'افزودن اعتبار':'Add credit'} title={fa?'افزودن':'Add'}>+</button>
        </div>
        <div className="mf-preview-stat-card mf-preview-income-card">
          <span className="mf-preview-stat-icon mf-energy-icon" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M22 2 7 22h10l-2 16 18-23H22z" fill="#ffd52e" stroke="#ff9e00" strokeWidth="2" strokeLinejoin="round"/></svg></span>
          <strong>85/100</strong>
          <button type="button" aria-label={fa?'افزودن انرژی':'Add energy'} title={fa?'افزودن':'Add'}>+</button>
        </div>
      </section>

      <div className="mf-preview-quick-actions">
        <button type="button" className="mf-preview-action mf-preview-chat-trigger" aria-label={fa?'چت':'Chat'} title={fa?'چت':'Chat'} onClick={() => setChatOpen(v => !v)}><span>✉</span></button>
        <button type="button" className="mf-preview-action mf-preview-settings-trigger" aria-label={fa?'تنظیمات':'Settings'} title={fa?'تنظیمات':'Settings'} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSettingsOpen(true); }}><span>⚙</span></button>
      </div>
      <button type="button" className="mf-preview-action mf-preview-management-trigger" aria-label={fa?'مدیریت':'Management'} title={fa?'مدیریت':'Management'} onClick={() => setManagementOpen(true)}><span aria-hidden="true">📋</span><small>{fa?'مدیریت':'MANAGEMENT'}</small></button>

      {managementOpen && <div className="mf-management-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setManagementOpen(false);}}>
        <section className="mf-management-panel" role="dialog" aria-modal="true" aria-label={fa?'پنل مدیریت':'Management panel'}>
          <header className="mf-management-header">
            <div><span className="mf-management-kicker">MAFIA FATHERS</span><h2>{fa?'مدیریت':'MANAGEMENT'}</h2></div>
            <button type="button" className="mf-management-close" onClick={()=>setManagementOpen(false)} aria-label={fa?'بستن':'Close'}>×</button>
          </header>
          <div className="mf-management-cards">
            <button type="button" className="mf-management-card" onClick={()=>{setManagementOpen(false);setMyJobOpen(true);}}>
              <img src="/management/job.svg" alt={fa?'دفتر شغل':'Business office'} />
              <div className="mf-management-card-title">{fa?'شغل من':'MY JOB'}</div>
            </button>
            <button type="button" className="mf-management-card" onClick={()=>{setManagementOpen(false);setMyPropertiesOpen(true);}}>
              <img src="/management/real-estate.svg" alt={fa?'ساختمان املاک':'Real estate building'} />
              <div className="mf-management-card-title">{fa?'املاک من':'MY REAL ESTATE'}</div>
            </button>
            <button type="button" className="mf-management-card" onClick={()=>{setManagementOpen(false);setMyParkingOpen(true);}}>
              <img src="/management/parking.svg" alt={fa?'پارکینگ خودروها':'Parking garage'} />
              <div className="mf-management-card-title">{fa?'پارکینگ من':'MY PARKING'}</div>
            </button>
          </div>
        </section>
      </div>}

      {myJobOpen && <div className="mf-management-overlay mf-job-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setMyJobOpen(false);}}>
        <section className="mf-management-panel mf-job-panel" role="dialog" aria-modal="true" aria-label={fa?'شغل من':'My job'}>
          <header className="mf-management-header">
            <div><span className="mf-management-kicker">MAFIA FATHERS · CAREER CENTER</span><h2>{fa?'شغل من':'MY CAREER'}</h2></div>
            <button type="button" className="mf-management-close" onClick={()=>setMyJobOpen(false)} aria-label={fa?'بستن':'Close'}>×</button>
          </header>
          <div className="mf-job-tabs" role="tablist" aria-label={fa?'دسته‌بندی مشاغل':'Job categories'}>
            <button type="button" role="tab" aria-selected={jobTab==='government'} className={jobTab==='government'?'active':''} onClick={()=>setJobTab('government')}>{fa?'شغل دولتی':'GOVERNMENT JOBS'}</button>
            <button type="button" role="tab" aria-selected={jobTab==='private'} className={jobTab==='private'?'active':''} onClick={()=>setJobTab('private')}>{fa?'شغل غیر دولتی':'PRIVATE JOBS'}</button>
          </div>
          {jobTab==='government' ? <>
            {registeredGovernmentJob && <div className="mf-job-registered" role="status">{fa?'شغل دولتی ثبت‌شده شما:':'Your registered government job:'} <b>{registeredGovernmentJob}</b></div>}
            <div className="mf-government-jobs">
              {[
                {id:'hospital',title:fa?'بیمارستان':'HOSPITAL',salary:'$800',image:'/management/job-hospital.svg',requirements:[fa?'نیازمند مدرک دانشگاهی پرستاری':'Requires a university degree in Nursing']},
                {id:'police',title:fa?'کارمند پلیس':'POLICE OFFICER',salary:'$800',image:'/management/job-police.svg',requirements:[fa?'نیازمند مدرک دانشگاهی افسری':'Requires a university degree in Police / Officer Studies',fa?'نیازمند خرید یک اسلحه از گان‌شاپ':'Requires purchasing one weapon from the Gun Shop']},
                {id:'municipality',title:fa?'کارمند شهرداری':'MUNICIPALITY EMPLOYEE',salary:'$900',image:'/management/job-municipality.svg',requirements:[fa?'نیازمند مدرک دانشگاهی مدیریت':'Requires a university degree in Management']},
                {id:'bank',title:fa?'کارمند بانک':'BANK EMPLOYEE',salary:'$700',image:'/management/job-bank.svg',requirements:[fa?'نیازمند مدرک دانشگاهی مدیریت':'Requires a university degree in Management']}
              ].map(job=><article className={'mf-government-job '+(selectedGovernmentJob===job.id?'selected':'')} key={job.id}>
                <img className="mf-government-job-image" src={job.image} alt={job.id}/>
                <div className="mf-government-job-info">
                  <h3>{job.title}</h3>
                  <div className="mf-government-job-salary">{fa?'حقوق روزانه':'DAILY SALARY'}: <b>{job.salary}</b></div>
                  <div className="mf-government-job-secondary">{fa?'امکان انتخاب شغل دوم غیر دولتی':'Eligible for a second, non-government job'}</div>
                  <div className="mf-government-job-requirements"><strong>{fa?'شرایط و مدارک لازم':'REQUIREMENTS'}</strong>{job.requirements.map((req,i)=><div key={i}><span>•</span> {req} <em>{fa?'(استعلام از سیستم بازی)':'(verify with game systems)'}</em></div>)}</div>
                  <button type="button" className="mf-job-select" onClick={()=>{setSelectedGovernmentJob(job.id);setJobTermsAccepted(false);}}>{selectedGovernmentJob===job.id?(fa?'انتخاب شده':'SELECTED'):(fa?'انتخاب این شغل':'SELECT JOB')}</button>
                </div>
              </article>)}
            </div>
            <div className="mf-job-legal">
              <p>{fa?'نکته مهم: بازیکنی که شغل دولتی دارد، در صورت انجام سرقت و اولین دستگیری توسط پلیس، از شغل دولتی اخراج می‌شود.':'IMPORTANT: A government employee caught by police for a robbery for the first time will be dismissed from their government job.'}</p>
              <label className="mf-job-accept"><input type="checkbox" checked={jobTermsAccepted} onChange={e=>setJobTermsAccepted(e.target.checked)}/><span>{fa?'موارد و شرایط بالا را قبول دارم.':'I accept all the terms and conditions above.'}</span></label>
              <button type="button" className="mf-job-confirm" disabled={!selectedGovernmentJob||!jobTermsAccepted} onClick={()=>{const labels={hospital:fa?'بیمارستان':'HOSPITAL',police:fa?'کارمند پلیس':'POLICE OFFICER',municipality:fa?'کارمند شهرداری':'MUNICIPALITY EMPLOYEE',bank:fa?'کارمند بانک':'BANK EMPLOYEE'};const label=labels[selectedGovernmentJob];setRegisteredGovernmentJob(label);localStorage.setItem('mf-government-job',label);setSelectedGovernmentJob('');setJobTermsAccepted(false);}}>{fa?'تأیید و ثبت شغل':'CONFIRM & REGISTER JOB'}</button>
            </div>
          </> : <div className="mf-job-coming-soon">{fa?'مشاغل غیر دولتی در این بخش اضافه خواهند شد.':'Private job listings will be added here.'}</div>}
          <p className="mf-job-preview-note">{fa?'توجه: این نسخه پیش‌نمایش است؛ استعلام مدرک، مالکیت اسلحه و ثبت نهایی شغل هنوز به دیتابیس و سامانه‌های بازی متصل نشده‌اند.':'Preview only: degree checks, weapon ownership checks, and final job registration are not yet connected to the game database.'}</p>
        </section>
      </div>}
      {myPropertiesOpen && <div className="mf-management-overlay mf-properties-overlay" onMouseDown={e=>{if(e.target===e.currentTarget){setMyPropertiesOpen(false);setPropertyAction(null);}}}>
        <section className="mf-management-panel mf-properties-panel" role="dialog" aria-modal="true" aria-label={fa?'املاک من':'My properties'}>
          <header className="mf-management-header">
            <div><span className="mf-management-kicker">MAFIA FATHERS · REAL ESTATE</span><h2>{fa?'املاک من':'MY PROPERTIES'}</h2></div>
            <button type="button" className="mf-management-close" onClick={()=>{setMyPropertiesOpen(false);setPropertyAction(null);}} aria-label={fa?'بستن':'Close'}>×</button>
          </header>
          <div className="mf-properties-list">
            {([]).map(item=><article className="mf-property-row" key={item.id}>
              <img className="mf-property-image" src={item.image} alt={item.type}/>
              <div className="mf-property-info">
                <h3>{item.name}</h3>
                <div className="mf-property-values"><span>{fa?'قیمت خرید':'Purchase'}: <b>{item.buy}</b></span><span>{fa?'ارزش فعلی':'Current value'}: <b>{item.now}</b></span></div>
                <p className="mf-property-address">{fa?'آدرس':'Address'}: {item.address}</p>
                <div className="mf-property-actions">
                  <button type="button" className="mf-property-sell" onClick={()=>setPropertyAction({kind:'sell',item})}>{fa?'فروش توسط مشاور املاک':'SELL VIA REALTOR'}</button>
                  <button type="button" className="mf-property-transfer" onClick={()=>{setTransferUsername('');setPropertyAction({kind:'transfer',item});}}>{fa?'انتقال سند به شخص':'TRANSFER DEED'}</button>
                </div>
              </div>
            </article>)}
          </div>
          {<div className="mf-properties-empty" role="status">{fa?'هنوز ملکی خریداری نکرده‌اید. املاک خریداری‌شده شما در این بخش نمایش داده می‌شوند.':'You have not purchased any properties yet. Your purchased properties will appear here.'}</div>}
        </section>
      </div>}
      {myParkingOpen && <div className="mf-management-overlay mf-properties-overlay mf-parking-overlay" onMouseDown={e=>{if(e.target===e.currentTarget){setMyParkingOpen(false);setVehicleAction(null);}}}>
        <section className="mf-management-panel mf-properties-panel mf-parking-panel" role="dialog" aria-modal="true" aria-label={fa?'پارکینگ من':'My parking'}>
          <header className="mf-management-header">
            <div><span className="mf-management-kicker">MAFIA FATHERS · VEHICLE GARAGE</span><h2>{fa?'پارکینگ من':'MY PARKING'}</h2></div>
            <button type="button" className="mf-management-close" onClick={()=>{setMyParkingOpen(false);setVehicleAction(null);}} aria-label={fa?'بستن':'Close'}>×</button>
          </header>
          <div className="mf-vehicles-list">
            {([]).map(item=><article className="mf-vehicle-row" key={item.id}>
              <img className="mf-vehicle-image" src={item.image} alt={item.type}/>
              <div className="mf-vehicle-info">
                <h3>{item.model}</h3>
                <div className="mf-vehicle-values"><span>{fa?'قیمت خرید':'Purchase price'}: <b>{item.buy}</b></span><span>{fa?'ارزش فعلی':'Current value'}: <b>{item.now}</b></span></div>
                <div className="mf-vehicle-actions">
                  <button type="button" className="mf-vehicle-sell" onClick={()=>setVehicleAction({kind:'sell',item})}>{fa?'فروش توسط نمایشگاه خودرو':'SELL VIA DEALERSHIP'}</button>
                  <button type="button" className="mf-vehicle-transfer" onClick={()=>{setVehicleRecipient('');setVehicleAction({kind:'transfer',item});}}>{fa?'انتقال سند به شخص':'TRANSFER OWNERSHIP'}</button>
                </div>
              </div>
            </article>)}
          </div>
          <div className="mf-vehicles-empty" role="status">{fa?'هنوز وسیله نقلیه‌ای خریداری نکرده‌اید. وسایل نقلیه خریداری‌شده شما در این بخش نمایش داده می‌شوند.':'You have not purchased any vehicles yet. Your purchased vehicles will appear here.'}</div>
        </section>
      </div>}
      {vehicleAction && <div className="mf-management-overlay mf-property-action-overlay mf-vehicle-action-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setVehicleAction(null);}}>
        <section className="mf-property-action-modal mf-vehicle-action-modal" role="dialog" aria-modal="true">
          <button type="button" className="mf-management-close" onClick={()=>setVehicleAction(null)}>×</button>
          <h3>{vehicleAction.kind==='sell'?(fa?'ثبت درخواست فروش در نمایشگاه':'LIST VEHICLE AT DEALERSHIP'):(fa?'انتقال سند به بازیکن':'TRANSFER VEHICLE OWNERSHIP')}</h3>
          <p>{vehicleAction.item.model}</p>
          {vehicleAction.kind==='sell'?<><p>{fa?'در نسخه پیش‌نمایش، درخواست فروش فقط نمایشی است و هنوز به نمایشگاه یا سرور بازی ارسال نمی‌شود.':'Preview only: this request is not yet sent to a dealership or the live game server.'}</p><button type="button" onClick={()=>setVehicleAction(null)}>{fa?'متوجه شدم':'GOT IT'}</button></>:<><label>{fa?'نام کاربری بازیکن مقصد':'Recipient player username'}</label><input value={vehicleRecipient} onChange={e=>setVehicleRecipient(e.target.value)} placeholder={fa?'نام کاربری دقیق را وارد کنید':'Enter exact username'}/><p>{fa?'انتقال مالکیت پس از بررسی بازیکن، تأیید دو طرف و اتصال به سرور بازی انجام می‌شود.':'Ownership transfer requires player verification, both players’ confirmation, and live game-server integration.'}</p><button type="button" disabled={!vehicleRecipient.trim()} onClick={()=>setVehicleAction(null)}>{fa?'بررسی بازیکن (پیش‌نمایش)':'CHECK PLAYER (PREVIEW)'}</button></>}
        </section>
      </div>}
      {propertyAction && <div className="mf-management-overlay mf-property-action-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setPropertyAction(null);}}>
        <section className="mf-property-action-modal" role="dialog" aria-modal="true">
          <button type="button" className="mf-management-close" onClick={()=>setPropertyAction(null)}>×</button>
          <h3>{propertyAction.kind==='sell'?(fa?'ثبت درخواست فروش ملک':'LIST PROPERTY WITH REALTOR'):(fa?'انتقال سند به بازیکن':'TRANSFER PROPERTY DEED')}</h3>
          <p>{propertyAction.item.name}</p>
          {propertyAction.kind==='sell'?<><p>{fa?'با تأیید، درخواست فروش این ملک برای مشاور املاک ثبت می‌شود. در نسخه پیش‌نمایش عملیات واقعی انجام نمی‌شود.':'This is a preview-only confirmation; no live listing will be created.'}</p><button type="button" onClick={()=>setPropertyAction(null)}>{fa?'متوجه شدم':'GOT IT'}</button></>:<><label>{fa?'نام کاربری بازیکن مقصد':'Recipient player username'}</label><input value={transferUsername} onChange={e=>setTransferUsername(e.target.value)} placeholder={fa?'نام کاربری دقیق را وارد کنید':'Enter exact username'}/><p>{fa?'انتقال سند فقط پس از تأیید دو بازیکن و اتصال به سرور بازی انجام خواهد شد.':'A deed transfer requires both players’ confirmation and the live game server.'}</p><button type="button" disabled={!transferUsername.trim()} onClick={()=>setPropertyAction(null)}>{fa?'بررسی بازیکن (پیش‌نمایش)':'CHECK PLAYER (PREVIEW)'}</button></>}
        </section>
      </div>}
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
