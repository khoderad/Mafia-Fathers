import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import ThreeCityPreview from './ThreeCityPreview.jsx';

const readLevels = () => {
  try { return { master:70, city:60, music:80, ...JSON.parse(localStorage.getItem('mf-sound-levels') || '{}') }; }
  catch { return { master:70, city:60, music:80 }; }
};
const iranNight = () => {
  const hour = Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
  return hour >= 19 || hour < 6;
};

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
  const [currentUserEmail, setCurrentUserEmail] = useState('');
  const isGameAdmin = currentUserEmail.trim().toLowerCase() === 'mohammadvashan@gmail.com';
  // Preview data contracts; live player records will populate these arrays when account data is connected.
  const [playerJob, setPlayerJob] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mf-preview-player-job') || 'null'); }
    catch { return null; }
  });
  const [selectedGovernmentJob, setSelectedGovernmentJob] = useState('');
  const [jobCategory,setJobCategory]=useState('government');
  const [storeType,setStoreType]=useState('general_shop');
  const [storeName,setStoreName]=useState('');
  const [storeActivity,setStoreActivity]=useState('auto_accessories');
  const [storeUnitId,setStoreUnitId]=useState('');
  const [storeUnits,setStoreUnits]=useState(()=>{try{return JSON.parse(localStorage.getItem('mf-preview-store-units')||'[]')}catch{return[]}});
  const [storeBusinesses,setStoreBusinesses]=useState(()=>{try{return JSON.parse(localStorage.getItem('mf-preview-store-businesses')||'[]')}catch{return[]}});
  const [storeNotice,setStoreNotice]=useState('');
  const [previewCash,setPreviewCash]=useState(()=>Number(localStorage.getItem('mf-preview-cash')||25000));
  const [municipalTreasury,setMunicipalTreasury]=useState(()=>Number(localStorage.getItem('mf-preview-municipal-treasury')||0));
  const [selectedCityBuilding,setSelectedCityBuilding]=useState(null);
  const [jobTermsAccepted, setJobTermsAccepted] = useState(false);
  const [jobApplicationNotice, setJobApplicationNotice] = useState('');
  const [playerProperties] = useState([]);
  const [playerVehicles] = useState([]);
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('mf-theme-mode') || 'auto');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('mf-sound-enabled') !== 'false');
  const [soundLevels, setSoundLevels] = useState(readLevels);
  const [language, setLanguage] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const fa = language === 'fa';

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase.auth.getSession().then(({data}) => {
      if (active) setCurrentUserEmail(data?.session?.user?.email || '');
    });
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setCurrentUserEmail(session?.user?.email || '');
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => { localStorage.setItem('mf-theme-mode', themeMode); }, [themeMode]);
  useEffect(() => { localStorage.setItem('mf-sound-enabled', String(soundEnabled)); }, [soundEnabled]);
  useEffect(() => {
    localStorage.setItem('mf-sound-levels', JSON.stringify(soundLevels));
    window.dispatchEvent(new CustomEvent('mf-audio-settings-change', { detail: { enabled: soundEnabled, levels: soundLevels } }));
  }, [soundEnabled, soundLevels]);
  useEffect(() => { localStorage.setItem('mf-language', language); document.documentElement.lang = language; }, [language]);
  useEffect(() => { localStorage.setItem('mf-preview-player-job', JSON.stringify(playerJob)); }, [playerJob]);
  useEffect(() => { localStorage.setItem('mf-preview-store-units',JSON.stringify(storeUnits)); },[storeUnits]);
  useEffect(() => { localStorage.setItem('mf-preview-store-businesses',JSON.stringify(storeBusinesses)); },[storeBusinesses]);
  useEffect(() => { localStorage.setItem('mf-preview-cash',String(previewCash)); },[previewCash]);
  useEffect(() => { localStorage.setItem('mf-preview-municipal-treasury',String(municipalTreasury)); },[municipalTreasury]);
  const registerPreviewStorefront=()=>{
    const unit=storeUnits.find(item=>item.id===storeUnitId);
    if(!unit){setStoreNotice(fa?'ابتدا باید مالک یک واحد تجاری مناسب باشی.':'You must own an eligible commercial unit first.');return;}
    const fee=storeType==='general_shop'?1000:storeType==='car_showroom'?3000:2000;
    if(previewCash<fee){setStoreNotice(fa?'موجودی کیف پول کافی نیست.':'Insufficient wallet balance.');return;}
    const business={id:'preview-'+Date.now(),type:storeType,name:storeName.trim(),activity:storeType==='general_shop'?storeActivity:null,unitId:unit.id,unitLabel:unit.label,fee,robberyRiskMultiplier:storeType==='gun_shop'?2:1,discountedWeapons:storeType==='gun_shop'};
    setPreviewCash(value=>value-fee);setMunicipalTreasury(value=>value+fee);setStoreBusinesses(value=>[business,...value]);setStoreName('');
    setStoreNotice(fa?'کسب‌وکار در پیش‌نمایش ثبت شد؛ هزینه از کیف پول آزمایشی کسر و به خزانه شهرداری اضافه شد.':'Preview business registered; the demo fee was deducted and credited to the municipal treasury.');
  };

  return (
    <main className={`app game-app landscape-preview-app ${(profileOpen || chatOpen || settingsOpen || managementOpen) ? 'has-open-panel' : ''}`}>
      <section className="content-grid city-screen">
        <div className="city-panel map-full-panel">
          <div className="panel-heading map-heading" style={{ position: 'absolute', zIndex: 100, pointerEvents: 'auto' }}>
            <div><p className="eyebrow">RENDERER COMPARISON</p><h2>Little Italy District</h2></div>
            <span className="district-tag">THREE.JS 3D WORLD</span>
          </div>
          <div className="landscape-renderer-viewport">
            <ThreeCityPreview key="three-renderer" themeMode={themeMode} onSelect={(index,building)=>setSelectedCityBuilding(building?{...building,index}:null)} />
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

      <button type="button" className="mf-management-launcher" onClick={() => { setManagementView('home'); setManagementOpen(true); }}>
        <span className="mf-management-launcher-icon">▦</span><span>{fa ? 'مدیریت' : 'MANAGEMENT'}</span>
      </button>

      <div className="mf-preview-side-actions">
        <button type="button" className="mf-preview-chat-trigger" aria-label={fa?'گفتگو':'Chat'} title={fa?'گفتگو':'Chat'} onClick={() => setChatOpen(v => !v)}>✉</button>
        <button type="button" className="mf-preview-settings-trigger" aria-label={fa?'تنظیمات':'Settings'} title={fa?'تنظیمات':'Settings'} onClick={() => setSettingsOpen(true)}>⚙</button>
      </div>

      {managementOpen && <div className="mf-management-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setManagementOpen(false); }}>
        <section className="mf-management-modal" role="dialog" aria-modal="true" aria-labelledby="mf-management-title">
          <header className="mf-settings-head mf-management-head">
            <div className="mf-settings-title-wrap"><span className="mf-settings-gear">▦</span><h2 id="mf-management-title">{fa ? 'مدیریت' : 'MANAGEMENT'}</h2></div>
            <button type="button" className="mf-settings-close" onClick={() => setManagementOpen(false)} aria-label="Close management">×</button>
          </header>
          {managementView === 'home' ? <div className="mf-management-grid">
            <button type="button" className="mf-management-card" onClick={() => setManagementView(playerJob ? 'job-owned' : 'job-select')}>
              <span className="mf-management-art mf-management-job"><span>💼</span><i>JOB</i></span><b>{fa ? 'شغل من' : 'MY JOB'}</b>
            </button>
            <button type="button" className="mf-management-card" onClick={() => setManagementView('properties')}>
              <span className="mf-management-art mf-management-property"><span>🏙️</span><i>PROPERTY</i></span><b>{fa ? 'املاک من' : 'MY PROPERTIES'}</b>
            </button>
            <button type="button" className="mf-management-card" onClick={() => setManagementView('parking')}>
              <span className="mf-management-art mf-management-parking"><span>🚘</span><i>PARKING</i></span><b>{fa ? 'پارکینگ من' : 'MY PARKING'}</b>
            </button>
          </div> : <div className="mf-management-detail">
            <button type="button" className="mf-management-back" onClick={() => setManagementView('home')}>← {fa ? 'بازگشت به مدیریت' : 'BACK TO MANAGEMENT'}</button>

            {managementView === 'job-select' && <section className="mf-management-section mf-job-application">
              <div className="mf-management-section-title"><span>💼</span><div><h3>{jobCategory==='store'?(fa?'ثبت فروشگاه و کسب‌وکار':'STORE REGISTRATION'):(fa?'انتخاب شغل دولتی':'GOVERNMENT JOBS')}</h3><p>{jobCategory==='store'?(fa?'نوع کسب‌وکار را انتخاب و شرایط ثبت را تکمیل کن.':'Choose a business type and complete registration.'):(fa?'یک موقعیت شغلی را انتخاب و شرایط استخدام را بررسی کنید.':'Select a position and review its requirements.')}</p></div></div>
              <div className="mf-job-tabs" role="tablist" aria-label={fa ? 'دسته‌بندی مشاغل' : 'Job categories'}>
                <button type="button" className={jobCategory==='government'?'active':''} role="tab" aria-selected={jobCategory==='government'} onClick={()=>setJobCategory('government')}>{fa ? 'شغل دولتی' : 'GOVERNMENT'}</button>
                <button type="button" className={jobCategory==='store'?'active':''} role="tab" aria-selected={jobCategory==='store'} onClick={()=>setJobCategory('store')}>{fa ? 'فروشگاه' : 'STORE'}</button>
                <button type="button" disabled role="tab" aria-selected="false">{fa ? 'سایر مشاغل' : 'OTHER JOBS'}</button>
              </div>
              {jobCategory==='government' && <><div className="mf-government-job-grid">
                {[
                  {id:'hospital-nurse',name:'بیمارستان',icon:'🏥',salary:800,degree:'مدرک پرستاری از دانشگاه'},
                  {id:'bank-employee',name:'کارمند بانک',icon:'🏦',salary:700,degree:'مدرک مدیریت از دانشگاه'},
                  {id:'municipal-employee',name:'کارمند شهرداری',icon:'🏛️',salary:900,degree:'مدرک مدیریت از دانشگاه'},
                  {id:'police-officer',name:'کارمند پلیس',icon:'👮',salary:800,degree:'مدرک افسری از دانشگاه'}
                ].map(job => <button type="button" key={job.id} className={'mf-government-job-card '+(selectedGovernmentJob===job.id?'selected':'')} onClick={() => {setSelectedGovernmentJob(job.id);setJobTermsAccepted(false);setJobApplicationNotice('');}}>
                  <span className={'mf-government-job-image '+job.id}><span>{job.icon}</span><i>MF CAREERS</i></span>
                  <span className="mf-government-job-info"><b>{job.name}</b><strong>$ {job.salary} <small>{fa?'حقوق روزانه':'DAILY PAY'}</small></strong><small>{fa?'امکان انتخاب شغل دوم غیردولتی':'A second private-sector job is allowed'}</small></span>
                  <span className="mf-job-radio">{selectedGovernmentJob===job.id?'✓':''}</span>
                </button>)}
              </div>
              {selectedGovernmentJob && <div className="mf-job-requirements">
                <h4>{fa?'شرایط استخدام':'EMPLOYMENT REQUIREMENTS'}</h4>
                <div className="mf-job-requirement"><span>⚖️</span><div><b>{fa?'عدم دستگیری توسط پلیس در ۳۰ روز اخیر':'No police arrest in the last 30 days'}</b><small>{fa?'استعلام سوابق بازداشت از سامانه پلیس الزامی است.':'Police-record verification required.'}</small></div><em>{fa?'نیازمند استعلام':'VERIFICATION REQUIRED'}</em></div>
                <div className="mf-job-requirement"><span>🎓</span><div><b>{[
                  ['hospital-nurse','مدرک پرستاری از دانشگاه'],
                  ['bank-employee','مدرک مدیریت از دانشگاه'],
                  ['municipal-employee','مدرک مدیریت از دانشگاه'],
                  ['police-officer','مدرک افسری از دانشگاه']
                ].find(([id])=>id===selectedGovernmentJob)?.[1]}</b><small>{fa?'استعلام مدرک تحصیلی از سامانه دانشگاه الزامی است.':'University degree verification required.'}</small></div><em>{fa?'نیازمند استعلام':'VERIFICATION REQUIRED'}</em></div>
                <div className="mf-job-requirement"><span>💼</span><div><b>{fa?'امکان انتخاب شغل دوم غیردولتی':'A second private-sector job is allowed'}</b><small>{fa?'پس از ثبت شغل دولتی می‌توانید شغل دوم انتخاب کنید.':'A private-sector secondary job can be added later.'}</small></div><em className="available">{fa?'مجاز':'ALLOWED'}</em></div>
              </div>}
              <label className="mf-job-terms"><input type="checkbox" checked={jobTermsAccepted} onChange={e=>{setJobTermsAccepted(e.target.checked);setJobApplicationNotice('');}}/><span>{fa?'موارد و شرایط بالا را قبول دارم':'I accept the requirements above'}</span></label>
              <button type="button" className="mf-job-confirm" disabled={!selectedGovernmentJob || !jobTermsAccepted} onClick={() => {
                const jobs=[{id:'hospital-nurse',name:'بیمارستان',salary:800,degree:'مدرک پرستاری از دانشگاه'},{id:'bank-employee',name:'کارمند بانک',salary:700,degree:'مدرک مدیریت از دانشگاه'},{id:'municipal-employee',name:'کارمند شهرداری',salary:900,degree:'مدرک مدیریت از دانشگاه'},{id:'police-officer',name:'کارمند پلیس',salary:800,degree:'مدرک افسری از دانشگاه'}];
                const job=jobs.find(x=>x.id===selectedGovernmentJob);
                setPlayerJob({...job,sector:'government',registeredAt:new Date().toISOString(),verificationStatus:'pending'});
                setJobApplicationNotice(fa?'در حالت پیش‌نمایش، شغل انتخابی ثبت شد. استعلام پلیس و دانشگاه هنوز به سامانه واقعی متصل نیست.':'Preview job selection saved. Police and university verification are not connected yet.');
              }}>{fa?'تأیید و ثبت شغل':'CONFIRM JOB'}</button>
              {jobApplicationNotice && <p className="mf-job-application-notice" role="status">{jobApplicationNotice}</p>}
              <p className="mf-job-verification-note">{fa?'توجه: ثبت این فرم در نسخه پیش‌نمایش محلی است؛ تأیید نهایی استخدام منوط به اتصال استعلام پلیس و دانشگاه به سرور بازی است.':'Preview only: final hiring requires live police and university verification.'}</p>
            
              </>}
              {jobCategory==='store'&&<div className="mf-storefront-panel">
                <div className="mf-store-choice-grid">
                  <button type="button" className={'mf-store-choice '+(storeType==='general_shop'?'selected':'')} onClick={()=>{setStoreType('general_shop');setStoreNotice('');}}><span className="mf-store-art general">🛍️</span><b>{fa?'فروشگاه معمولی':'GENERAL STORE'}</b><small>{fa?'فروش انواع کالا و محصولات':'Retail shop for everyday goods'}</small><strong>$ 1,000</strong></button>
                  <button type="button" className={'mf-store-choice '+(storeType==='car_showroom'?'selected':'')} onClick={()=>{setStoreType('car_showroom');setStoreNotice('');}}><span className="mf-store-art cars">🚘</span><b>{fa?'نمایشگاه خودرو':'CAR SHOWROOM'}</b><small>{fa?'خرید و فروش خودرو با سود نمایشگاه':'Buy and resell vehicles with a showroom margin'}</small><strong>$ 3,000</strong></button>
                  <button type="button" className={'mf-store-choice '+(storeType==='gun_shop'?'selected':'')} onClick={()=>{setStoreType('gun_shop');setStoreNotice('');}}><span className="mf-store-art guns">🛡️</span><b>{fa?'گان‌شاپ':'GUN SHOP'}</b><small>{fa?'فروش سلاح با قیمت مناسب؛ ریسک سرقت مسلحانه دوبرابر':'Discounted weapons; armed robbery risk is doubled'}</small><strong>$ 2,000</strong></button>
                </div>
                <div className="mf-store-register">
                  <div className="mf-store-register-head"><div><small>{fa?'ثبت کسب‌وکار جدید':'NEW BUSINESS REGISTRATION'}</small><h4>{storeType==='general_shop'?(fa?'فروشگاه معمولی':'General Store'):storeType==='car_showroom'?(fa?'نمایشگاه خودرو':'Car Showroom'):(fa?'گان‌شاپ':'Gun Shop')}</h4></div><b>$ {(storeType==='general_shop'?1000:storeType==='car_showroom'?3000:2000).toLocaleString('en-US')}</b></div>
                  <label>{fa?'نام فروشگاه یا نمایشگاه':'Business name'}</label><input value={storeName} maxLength={40} onChange={e=>{setStoreName(e.target.value);setStoreNotice('');}} placeholder={fa?'نام دلخواه را وارد کن':'Enter a business name'}/>
                  {storeType==='general_shop'&&<><label>{fa?'نوع فعالیت فروشگاه':'Store category'}</label><select value={storeActivity} onChange={e=>setStoreActivity(e.target.value)}><option value="auto_accessories">{fa?'لوازم خودرو':'Auto accessories'}</option><option value="mobile">{fa?'موبایل‌فروشی':'Mobile store'}</option><option value="clothing">{fa?'بوتیک لباس':'Clothing boutique'}</option><option value="jewelry">{fa?'جواهر‌فروشی':'Jewelry store'}</option><option value="grocery">{fa?'فروشگاه مواد غذایی':'Grocery store'}</option></select></>}
                  <label>{fa?'واحد موردنیاز':'Required property unit'}</label>
                  {storeUnits.length>0?<select value={storeUnitId} onChange={e=>setStoreUnitId(e.target.value)}><option value="">{fa?'انتخاب واحد':'Select a unit'}</option>{storeUnits.filter(unit=>storeType==='gun_shop'?unit.type==='gunshop':unit.type==='shop').map(unit=><option key={unit.id} value={unit.id}>{unit.label}</option>)}</select>:<div className="mf-store-no-unit"><b>{fa?'هنوز واحد موردنیاز را نداری':'No eligible unit owned yet'}</b><p>{fa?'پنل را ببند و در نقشه شهر روی ساختمان شاپ یا گان‌شاپ کلیک کن؛ خرید واحد از بازار املاک انجام می‌شود.':'Close this panel and select a Shop or Gun Shop building on the city map. The unit must be purchased from the property market.'}</p>{selectedCityBuilding&&<span className="mf-store-map-selection">{fa?'آخرین ساختمان انتخاب‌شده: ':'Last selected building: '}{selectedCityBuilding.type==='gunshop'?(fa?'گان‌شاپ':'Gun Shop'):selectedCityBuilding.type==='shop'?(fa?'شاپ':'Shop'):(selectedCityBuilding.type||'Building')} · #{selectedCityBuilding.index}</span>}<button type="button" onClick={()=>setManagementOpen(false)}>{fa?'بازگشت به نقشه شهر':'RETURN TO CITY MAP'}</button></div>}
                  <div className="mf-store-fee-note"><span>{fa?'هزینه فقط پس از تأیید کسر می‌شود.':'The fee is charged only after confirmation.'}</span><span>{fa?'تمام مبلغ به خزانه شهرداری واریز می‌شود.':'The full fee goes to the municipal treasury.'}</span><span>{fa?'می‌توانی هم‌زمان شغل دولتی‌ات را هم حفظ کنی.':'You may keep a government job at the same time.'}</span></div>
                  <div className="mf-store-wallet-line"><span>{fa?'موجودی کیف پول':'Wallet balance'}</span><b>$ {previewCash.toLocaleString('en-US')}</b></div>
                  <button type="button" className="mf-job-confirm mf-store-confirm" disabled={!storeUnits.some(unit=>unit.id===storeUnitId&&(storeType==='gun_shop'?unit.type==='gunshop':unit.type==='shop'))||storeName.trim().length<2||previewCash<(storeType==='general_shop'?1000:storeType==='car_showroom'?3000:2000)} onClick={registerPreviewStorefront}>{fa?'تأیید و ثبت کسب‌وکار':'CONFIRM BUSINESS'}</button>
                  {storeNotice&&<p className="mf-job-application-notice" role="status">{storeNotice}</p>}
                  <p className="mf-job-verification-note">{fa?'نسخه پیش‌نمایش: تراکنش‌ها در همین مرورگر شبیه‌سازی می‌شوند و هنوز به کیف پول و خزانه واقعی سرور متصل نیستند.':'Preview only: transactions are simulated in this browser and are not connected to the live server wallet or treasury.'}</p>
                </div>
                {storeBusinesses.length>0&&<div className="mf-store-owned"><h4>{fa?'کسب‌وکارهای ثبت‌شده':'YOUR REGISTERED BUSINESSES'}</h4>{storeBusinesses.map(business=><article key={business.id}><div><b>{business.name}</b><small>{business.type==='general_shop'?(fa?'فروشگاه معمولی':'General store'):business.type==='car_showroom'?(fa?'نمایشگاه خودرو':'Car showroom'):(fa?'گان‌شاپ':'Gun shop')} · {business.activity||business.unitLabel}</small></div><strong>$ {business.fee.toLocaleString('en-US')}</strong></article>)}</div>}
                {isGameAdmin && <div className="mf-store-treasury"><span>{fa?'موجودی آزمایشی خزانه شهرداری':'DEMO MUNICIPAL TREASURY'}</span><b>$ {municipalTreasury.toLocaleString('en-US')}</b></div>}
              </div>}
</section>}
            {managementView === 'job-owned' && <section className="mf-management-section">
              <div className="mf-management-section-title"><span>💼</span><div><h3>{fa ? 'مدیریت شغل من' : 'MY JOB'}</h3><p>{playerJob?.name}</p></div></div>
              <div className="mf-management-empty-state"><span>🏢</span><b>{fa ? 'پنل اختصاصی شغل' : 'JOB DASHBOARD'}</b><p>{fa ? 'پنل اختصاصی این شغل در مرحله طراحی بعدی تکمیل می‌شود.' : 'The job-specific dashboard will be built in the next stage.'}</p></div>
              <button type="button" className="mf-job-confirm" onClick={()=>{setJobCategory('store');setManagementView('job-select');}}>{fa?'انتخاب شغل دوم و فروشگاه':'CHOOSE A SECOND JOB OR STORE'}</button>
            </section>}
            {managementView === 'properties' && <section className="mf-management-section">
              <div className="mf-management-section-title"><span>🏙️</span><div><h3>{fa ? 'املاک من' : 'MY PROPERTIES'}</h3><p>{fa ? 'تمامی املاک ثبت‌شده به نام بازیکن' : 'All properties owned by this player'}</p></div></div>
              {playerProperties.length ? playerProperties.map((property,index) => <article className="mf-owned-asset-row" key={property.id || index}>
                <div className="mf-owned-asset-image">{property.image ? <img src={property.image} alt={property.name || ''}/> : <span>🏢</span>}</div>
                <div className="mf-owned-asset-info"><b>{property.name || (fa ? 'ملک' : 'Property')}</b><span><strong>{fa ? 'ارزش مالی:' : 'Value:'}</strong> {property.value}</span><span><strong>{fa ? 'آدرس:' : 'Address:'}</strong> {property.address}</span><span><strong>{fa ? 'نوع ملک:' : 'Type:'}</strong> {property.type}</span><span><strong>{fa ? 'تاریخ خرید:' : 'Purchase date:'}</strong> {property.purchaseDate}</span></div>
                <button type="button" className="mf-owned-asset-sell" disabled>{fa ? 'فروش' : 'SELL'}</button>
              </article>) : <div className="mf-management-empty-state"><span>🏠</span><b>{fa ? 'ملکی ثبت نشده است' : 'NO PROPERTIES YET'}</b><p>{fa ? 'با خرید ملک، اطلاعات و جزئیات آن در این فهرست نمایش داده می‌شود.' : 'Purchased properties will appear here with their details.'}</p></div>}
            </section>}
            {managementView === 'parking' && <section className="mf-management-section">
              <div className="mf-management-section-title"><span>🚘</span><div><h3>{fa ? 'پارکینگ من' : 'MY PARKING'}</h3><p>{fa ? 'تمامی وسایل نقلیه متعلق به بازیکن' : 'All vehicles owned by this player'}</p></div></div>
              {playerVehicles.length ? playerVehicles.map((vehicle,index) => <article className="mf-owned-asset-row" key={vehicle.id || index}>
                <div className="mf-owned-asset-image">{vehicle.image ? <img src={vehicle.image} alt={vehicle.name || ''}/> : <span>🚘</span>}</div>
                <div className="mf-owned-asset-info"><b>{vehicle.name || (fa ? 'وسیله نقلیه' : 'Vehicle')}</b><span><strong>{fa ? 'نوع وسیله:' : 'Vehicle type:'}</strong> {vehicle.type}</span><span><strong>{fa ? 'ارزش مالی:' : 'Value:'}</strong> {vehicle.value}</span><span><strong>{fa ? 'تاریخ خرید:' : 'Purchase date:'}</strong> {vehicle.purchaseDate}</span></div>
                <button type="button" className="mf-owned-asset-sell" disabled>{fa ? 'فروش' : 'SELL'}</button>
              </article>) : <div className="mf-management-empty-state"><span>🚗</span><b>{fa ? 'وسیله نقلیه‌ای ثبت نشده است' : 'NO VEHICLES YET'}</b><p>{fa ? 'با خرید وسیله نقلیه، تصویر و مشخصات آن در این فهرست نمایش داده می‌شود.' : 'Purchased vehicles will appear here with their details.'}</p></div>}
            </section>}
          </div>}
          <div className="mf-management-version">MAFIA FATHERS · MANAGEMENT</div>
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
