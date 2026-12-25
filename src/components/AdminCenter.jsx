import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  adjustPlayerWallet,
  fetchAdminCollection,
  fetchAdminPlayerDetail,
  fetchAuditLogs,
  fetchDashboardStats,
  fetchEconomyAnalytics,
  fetchGameLogs,
  fetchLiveMapOverview,
  fetchSystemSettings,
  manageAdminMember,
  moderatePlayer,
  searchAdminPlayers,
  updateSystemSettings,
  verifyAdminAccess,
} from '../services/adminData.js';
import AdminProductsTab from './AdminProductsTab.jsx';
import '../admin-center.css';

const TABS = [
  { id: 'dashboard', label: 'داشبورد اصلی', icon: 'dashboard' },
  { id: 'players', label: 'مدیریت بازیکنان', icon: 'players' },
  { id: 'economy', label: 'اقتصاد و بانک', icon: 'economy' },
  { id: 'jobs', label: 'مدیریت مشاغل', icon: 'jobs' },
  { id: 'products', label: 'محصولات', icon: 'products' },
  { id: 'properties', label: 'املاک و ساختمان‌ها', icon: 'properties' },
  { id: 'vehicles', label: 'وسایل نقلیه', icon: 'vehicles' },
  { id: 'police', label: 'پلیس و امنیت', icon: 'police' },
  { id: 'families', label: 'خانواده‌ها', icon: 'families' },
  { id: 'reports', label: 'گزارش‌ها و شکایات', icon: 'reports' },
  { id: 'events', label: 'رویدادها و اطلاعیه‌ها', icon: 'events' },
  { id: 'settings', label: 'تنظیمات بازی', icon: 'settings' },
  { id: 'admins', label: 'ادمین‌ها و فعالیت‌ها', icon: 'admins' },
  { id: 'logs', label: 'لاگ بازی', icon: 'logs' },
  { id: 'analytics', label: 'نمودار اقتصاد', icon: 'analytics' },
];

function TabIcon({ name }) {
  const paths = {
    dashboard: <path d="M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zm10-18v6h8V3h-8z" />,
    players: <path d="M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.7 0-8 1.3-8 4v2h10v-2c0-1.4.7-2.6 1.8-3.4A12 12 0 0 0 8 13zm8 0c-3 0-9 1.5-9 4.5V20h18v-2.5c0-3-6-4.5-9-4.5z" />,
    economy: <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 15v1h-2v-1a3.2 3.2 0 0 1-2.6-2l1.8-.8a1.6 1.6 0 0 0 1.8 1c1 0 1.6-.4 1.6-1s-.6-1-2-1.4c-1.8-.5-3-1.2-3-2.9a2.8 2.8 0 0 1 2.4-2.8V6h2v1a3 3 0 0 1 2.3 1.7l-1.7.8A1.5 1.5 0 0 0 12 8.7c-.8 0-1.4.4-1.4.9s.5.9 2 1.3c1.9.5 3 1.3 3 3a2.9 2.9 0 0 1-2.6 3.1z" />,
    jobs: <path d="M9 3h6a2 2 0 0 1 2 2v2h4a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a1 1 0 0 1 1-1h4V5a2 2 0 0 1 2-2zm0 4h6V5H9v2z" />,
    products: <path d="M12 2L3 7v10l9 5 9-5V7l-9-5zm0 2.3L18.4 8 12 11.7 5.6 8 12 4.3zM5 9.6l6 3.4v6.6l-6-3.3V9.6zm14 6.7l-6 3.3V13l6-3.4v6.7z" />,
    properties: <path d="M3 21h18v-2h-1V7l-8-4-8 4v12H3v2zm6-11h2v2H9v-2zm4 0h2v2h-2v-2zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2z" />,
    vehicles: <path d="M5 11l1.8-4.5A2 2 0 0 1 8.6 5h6.8a2 2 0 0 1 1.8 1.5L19 11h1a1 1 0 0 1 1 1v6h-2v1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1H3v-6a1 1 0 0 1 1-1h1zm2.5 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm9 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />,
    police: <path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3zm0 5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4L9.4 15.2l.5-3-2.2-2.1 3-.4L12 7z" />,
    families: <path d="M12 3L4 8l2 2v9h12v-9l2-2-8-5zm0 3.2l4 2.5V17H8V8.7l4-2.5z" />,
    reports: <path d="M4 3h16a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H8l-4 3V4a1 1 0 0 1 0-1zm7 4v5h2V7h-2zm0 7v2h2v-2h-2z" />,
    events: <path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10z" />,
    settings: <path d="M12 8.5a3.5 3.5 0 1 0 3.5 3.5A3.5 3.5 0 0 0 12 8.5zm8.6 2.5l-1.9-.3a7 7 0 0 0-.6-1.4l1.1-1.6-1.6-1.6-1.6 1.1a7 7 0 0 0-1.4-.6L13 3.4h-2l-.3 1.9a7 7 0 0 0-1.4.6L7.7 4.8 6.1 6.4l1.1 1.6a7 7 0 0 0-.6 1.4l-1.9.3v2l1.9.3a7 7 0 0 0 .6 1.4L6.1 15l1.6 1.6 1.6-1.1a7 7 0 0 0 1.4.6l.3 1.9h2l.3-1.9a7 7 0 0 0 1.4-.6l1.6 1.1 1.6-1.6-1.1-1.6a7 7 0 0 0 .6-1.4l1.9-.3z" />,
    admins: <path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3zm-1 13l-3-3 1.4-1.4L11 12.2l4.6-4.6L17 9l-6 6z" />,
    logs: <path d="M4 5h16v2H4V5zm0 6h16v2H4v-2zm0 6h10v2H4v-2z" />,
    analytics: <path d="M3 3h2v16h16v2H3V3zm4 12l4-5 4 3 5-7 1.6 1.2-6.2 8.6-4-3-2.8 3.6L7 15z" />,
  };
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{paths[name] || paths.dashboard}</svg>;
}

const fmtNum = (n) => Number(n || 0).toLocaleString('fa-IR');
const fmtUsd = (n) => `$ ${Number(n || 0).toLocaleString('en-US')}`;
const fmtTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('fa-IR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
};

function EconomyLineChart({ series }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!series || series.length === 0) {
    return <p className="nx-adm-empty">هنوز تراکنش اقتصادی ثبت‌شده‌ای برای رسم نمودار در این بازه زمانی وجود ندارد.</p>;
  }
  const w = 600;
  const h = 155;
  const padX = 28;
  const padY = 18;
  const vals = series.map((p) => Number(p.supply || 0));
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(1, maxV - minV);
  const pts = series.map((p, i) => {
    const x = series.length === 1 ? w / 2 : padX + (i / (series.length - 1)) * (w - padX * 2);
    const y = h - padY - ((Number(p.supply || 0) - minV) / span) * (h - padY * 2);
    return { x, y, ...p };
  });
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${h - padY} L${pts[0].x.toFixed(1)},${h - padY} Z`;
  const active = hoverIdx != null ? pts[hoverIdx] : pts[pts.length - 1];

  return (
    <div className="nx-adm-chart-wrap">
      <div className="nx-adm-chart-tooltip">
        <span>{fmtTime(active.ts)}</span>
        <b>{fmtUsd(active.supply)}</b>
        <em className={Number(active.net_delta) >= 0 ? 'is-pos' : 'is-neg'}>
          {Number(active.net_delta) >= 0 ? '+' : ''}{fmtUsd(active.net_delta)}
        </em>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="nx-adm-chart-svg" role="img" aria-label="نمودار پول در گردش">
        <defs>
          <linearGradient id="nxEcoFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#nxEcoFill)" />
        <path d={lineD} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={hoverIdx === i ? 5 : 3}
            fill={hoverIdx === i ? '#a5f3fc' : '#0ea5e9'}
            stroke="#082038"
            strokeWidth="1.5"
            onMouseEnter={() => setHoverIdx(i)}
            onClick={() => setHoverIdx(i)}
            style={{ cursor: 'pointer' }}
          />
        ))}
      </svg>
    </div>
  );
}

export default function AdminCenter({ session, onClose }) {
  const [authState, setAuthState] = useState({ checking: true, authorized: false, missingMigration: false });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mapPreviewMode, setMapPreviewMode] = useState(false);
  const [notice, setNotice] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Dashboard
  const [stats, setStats] = useState(null);
  const [dashErr, setDashErr] = useState('');

  // Players
  const [playerQuery, setPlayerQuery] = useState('');
  const [players, setPlayers] = useState([]);
  const [playersErr, setPlayersErr] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [playerDetail, setPlayerDetail] = useState(null);
  const [modAction, setModAction] = useState('warning');
  const [modReason, setModReason] = useState('');
  const [modLevel, setModLevel] = useState('1');
  const [modHours, setModHours] = useState('24');

  // Economy & Bank
  const [wallets, setWallets] = useState([]);
  const [recentTx, setRecentTx] = useState([]);
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [walTargetId, setWalTargetId] = useState('');
  const [walDelta, setWalDelta] = useState('');
  const [walReason, setWalReason] = useState('');
  const [walConfirmStep, setWalConfirmStep] = useState(false);

  // Jobs / Properties / Vehicles / Police / Families / Reports / Events / Settings / Admins
  const [jobConfigs, setJobConfigs] = useState([]);
  const [mapData, setMapData] = useState({ buildings: [], units: [] });
  const [selectedBuildingId, setSelectedBuildingId] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [policeRows, setPoliceRows] = useState([]);
  const [families, setFamilies] = useState([]);
  const [reports, setReports] = useState([]);
  const [cityEvents, setCityEvents] = useState([]);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventMsg, setNewEventMsg] = useState('');
  const [newEventType, setNewEventType] = useState('announcement');
  const [newEventReward, setNewEventReward] = useState('0');
  const [settings, setSettings] = useState(null);
  const [settingsReason, setSettingsReason] = useState('');
  const [adminMembers, setAdminMembers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('moderator');
  const [newAdminReason, setNewAdminReason] = useState('');

  // Game Logs
  const [gameLogs, setGameLogs] = useState([]);
  const [logTotal, setLogTotal] = useState(0);
  const [logPage, setLogPage] = useState(1);
  const [logType, setLogType] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [logDateFrom, setLogDateFrom] = useState('');
  const [logDateTo, setLogDateTo] = useState('');
  const [logErr, setLogErr] = useState('');

  // Economy Analytics
  const [ecoRange, setEcoRange] = useState('7d');
  const [ecoData, setEcoData] = useState(null);
  const [ecoErr, setEcoErr] = useState('');

  // 1. Server-side authorization check on open
  useEffect(() => {
    let alive = true;
    async function check() {
      const res = await verifyAdminAccess();
      if (!alive) return;
      setAuthState({ checking: false, ...res });
    }
    check();
    return () => { alive = false; };
  }, [session?.user?.id]);

  // 2. Load active tab data from real Supabase tables/RPCs
  async function loadTabData(tab) {
    if (!authState.authorized) return;
    setNotice(null);
    if (tab === 'dashboard') {
      const res = await fetchDashboardStats();
      if (res.error) setDashErr(res.error);
      else { setStats(res.data); setDashErr(''); setLastUpdated(new Date()); }
    } else if (tab === 'players') {
      const [dashRes, pRes] = await Promise.all([
        fetchDashboardStats(),
        searchAdminPlayers(playerQuery, 50),
      ]);
      if (!dashRes.error) setStats(dashRes.data);
      if (pRes.error) setPlayersErr(pRes.error);
      else { setPlayers(pRes.players); setPlayersErr(''); setLastUpdated(new Date()); }
    } else if (tab === 'economy') {
      const [wRes, tRes, sRes] = await Promise.all([
        fetchAdminCollection('player_wallets', 'user_id,balance,updated_at', { orderBy: 'balance', ascending: false, limit: 40 }),
        fetchAdminCollection('wallet_transactions', '*', { orderBy: 'created_at', ascending: false, limit: 50 }),
        fetchSystemSettings(),
      ]);
      setWallets(wRes.rows);
      setRecentTx(tRes.rows);
      if (sRes.settings) setSettings(sRes.settings);
      setLastUpdated(new Date());
    } else if (tab === 'jobs') {
      const res = await fetchAdminCollection('admin_job_configs', '*', { orderBy: 'job_id', ascending: true, limit: 50 });
      setJobConfigs(res.rows);
      setLastUpdated(new Date());
    } else if (tab === 'properties') {
      const res = await fetchLiveMapOverview();
      setMapData(res);
      setLastUpdated(new Date());
    } else if (tab === 'vehicles') {
      const res = await fetchAdminCollection('player_vehicles', '*', { orderBy: 'created_at', ascending: false, limit: 60 });
      setVehicles(res.rows);
      setLastUpdated(new Date());
    } else if (tab === 'police') {
      const res = await fetchAdminCollection('player_career_state', '*', { orderBy: 'updated_at', ascending: false, limit: 60 });
      setPoliceRows(res.rows);
      setLastUpdated(new Date());
    } else if (tab === 'families') {
      const res = await fetchAdminCollection('families', '*', { orderBy: 'created_at', ascending: false, limit: 50 });
      setFamilies(res.rows);
      setLastUpdated(new Date());
    } else if (tab === 'reports') {
      const res = await fetchAdminCollection('player_reports', '*', { orderBy: 'created_at', ascending: false, limit: 50 });
      setReports(res.rows);
      setLastUpdated(new Date());
    } else if (tab === 'events') {
      const res = await fetchAdminCollection('city_events', '*', { orderBy: 'created_at', ascending: false, limit: 40 });
      setCityEvents(res.rows);
      setLastUpdated(new Date());
    } else if (tab === 'settings') {
      const res = await fetchSystemSettings();
      if (res.settings) setSettings(res.settings);
      setLastUpdated(new Date());
    } else if (tab === 'admins') {
      const [mRes, aRes] = await Promise.all([
        fetchAdminCollection('admin_members', '*', { orderBy: 'created_at', ascending: true, limit: 50 }),
        fetchAuditLogs(50),
      ]);
      setAdminMembers(mRes.rows);
      setAuditLogs(aRes.rows);
      setLastUpdated(new Date());
    } else if (tab === 'logs') {
      const res = await fetchGameLogs({
        eventType: logType,
        search: logSearch,
        dateFrom: logDateFrom ? new Date(logDateFrom).toISOString() : null,
        dateTo: logDateTo ? new Date(`${logDateTo}T23:59:59`).toISOString() : null,
        page: logPage,
        pageSize: 25,
      });
      if (res.error) setLogErr(res.error);
      else { setGameLogs(res.rows); setLogTotal(res.total); setLogErr(''); setLastUpdated(new Date()); }
    } else if (tab === 'analytics') {
      const res = await fetchEconomyAnalytics(ecoRange);
      if (res.error) setEcoErr(res.error);
      else { setEcoData(res.data); setEcoErr(''); setLastUpdated(new Date()); }
    }
  }

  useEffect(() => {
    if (authState.authorized) loadTabData(activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authState.authorized, activeTab, ecoRange, logPage]);

  // Open selected player detail
  async function openPlayer(userId) {
    setSelectedPlayerId(userId);
    setPlayerDetail(null);
    const res = await fetchAdminPlayerDetail(userId);
    setPlayerDetail(res.detail);
  }

  async function submitModeration(e) {
    e.preventDefault();
    if (!selectedPlayerId || !modReason.trim()) return;
    const res = await moderatePlayer({
      userId: selectedPlayerId,
      action: modAction,
      reason: modReason.trim(),
      newLevel: modAction === 'level_change' ? Number(modLevel) : null,
      banHours: modAction === 'temp_ban' ? Number(modHours) : null,
    });
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: 'عملیات مدیریتی با موفقیت ثبت و در لاگ ادمین ذخیره شد.' });
    setModReason('');
    openPlayer(selectedPlayerId);
    loadTabData('players');
  }

  async function submitWalletAdjust(e) {
    e.preventDefault();
    if (!walTargetId.trim() || !walDelta || !walReason.trim()) return;
    if (!walConfirmStep) { setWalConfirmStep(true); return; }
    const res = await adjustPlayerWallet({
      userId: walTargetId.trim(),
      delta: Number(walDelta),
      reason: walReason.trim(),
    });
    setWalConfirmStep(false);
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: `موجودی به‌روزرسانی شد (${fmtUsd(res.data.previous_balance)} ← ${fmtUsd(res.data.new_balance)})` });
    setWalDelta(''); setWalReason('');
    loadTabData('economy');
  }

  async function submitSettings(e) {
    e.preventDefault();
    if (!settings || !settingsReason.trim()) return;
    const res = await updateSystemSettings(settings, settingsReason.trim());
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setSettings(res.settings);
    setSettingsReason('');
    setNotice({ type: 'ok', text: 'تنظیمات بازی با موفقیت ذخیره و در لاگ ادمین ثبت شد.' });
  }

  async function submitAddAdmin(e) {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    const res = await manageAdminMember({
      email: newAdminEmail.trim(),
      role: newAdminRole,
      reason: newAdminReason.trim() || 'Admin role assignment',
    });
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: 'نقش مدیریتی با موفقیت ثبت شد.' });
    setNewAdminEmail(''); setNewAdminReason('');
    loadTabData('admins');
  }

  async function createCityEvent(e) {
    e.preventDefault();
    if (!supabase || !newEventTitle.trim() || !newEventMsg.trim()) return;
    const { error } = await supabase.from('city_events').insert({
      title: newEventTitle.trim(),
      message: newEventMsg.trim(),
      event_type: newEventType,
      reward_amount: Number(newEventReward || 0),
      created_by: session?.user?.id,
    });
    if (error) { setNotice({ type: 'err', text: error.message }); return; }
    setNotice({ type: 'ok', text: 'رویداد / اطلاعیه با موفقیت ثبت شد.' });
    setNewEventTitle(''); setNewEventMsg(''); setNewEventReward('0');
    loadTabData('events');
  }

  async function updateReportStatus(id, status) {
    if (!supabase) return;
    const { error } = await supabase.from('player_reports').update({
      status,
      handled_by: session?.user?.id,
      updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) { setNotice({ type: 'err', text: error.message }); return; }
    setNotice({ type: 'ok', text: 'وضعیت گزارش به‌روزرسانی شد.' });
    loadTabData('reports');
  }

  const filteredTx = useMemo(() => {
    if (!suspiciousOnly) return recentTx;
    return recentTx.filter((t) => Math.abs(Number(t.amount || 0)) >= 50000);
  }, [recentTx, suspiciousOnly]);

  const roleLabels = {
    super_admin: 'Super Admin (مالک اصلی)',
    administrator: 'Administrator (مدیر شهر)',
    moderator: 'Moderator (ناظر)',
    support: 'Support (پشتیبان)',
  };

  return (
    <div
      className={`nx-adm-overlay ${mapPreviewMode ? 'is-map-peek' : ''}`}
      onMouseDown={(e) => { if (e.target === e.currentTarget && !mapPreviewMode) onClose?.(); }}
    >
      <section className="nx-adm-shell" role="dialog" aria-modal="true" aria-label="پنل مدیریت مرکزی Nexora City" dir="rtl">
        {/* Top bar */}
        <header className="nx-adm-topbar">
          <div className="nx-adm-brand">
            <span className="nx-adm-shield" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3zm-1 13l-3-3 1.4-1.4L11 12.2l4.6-4.6L17 9l-6 6z"/></svg>
            </span>
            <div>
              <h1>مرکز مدیریت Nexora City</h1>
              <small dir="ltr">
                {authState.email || session?.user?.email || '—'} ·{' '}
                {authState.checking
                  ? 'در حال بررسی مجوز'
                  : authState.authorized
                    ? authState.role
                    : authState.missingMigration
                      ? 'محدودیت API سرور'
                      : 'دسترسی غیرمجاز'}
              </small>
            </div>
          </div>

          <div className="nx-adm-top-actions">
            <span className={`nx-adm-srv-badge ${authState.authorized ? 'is-ok' : 'is-warn'}`}>
              <i />{authState.authorized ? 'سرور متصل' : 'عدم تأیید دسترسی'}
            </span>
            <button
              type="button"
              className="nx-adm-top-btn"
              onClick={() => setMapPreviewMode((v) => !v)}
            >
              {mapPreviewMode ? 'بازگشت به پنل' : 'مشاهده مپ زنده'}
            </button>
            <button type="button" className="nx-adm-top-btn" onClick={() => loadTabData(activeTab)}>
              به‌روزرسانی
            </button>
            <button type="button" className="nx-adm-top-btn is-exit" onClick={onClose}>
              خروج ×
            </button>
          </div>
        </header>

        {authState.checking ? (
          <div className="nx-adm-gate">در حال بررسی هویت و مجوز مدیریتی در سرور…</div>
        ) : !authState.authorized ? (
          <div className="nx-adm-gate is-denied">
            <h2>دسترسی غیرمجاز یا اختلال در API مدیریتی</h2>
            <p>
              {authState.missingMigration
                ? <>تابع تأیید دسترسی مدیریتی از API دیتابیس در دسترس نیست. وجود تابع، مجوز اجرای آن و تازه‌سازی schema cache باید بررسی شود؛ از اجرای دوباره مایگریشن‌های قدیمی خودداری کنید.</>
                : 'دسترسی به پنل مدیریت فقط پس از تأیید سمت سرور (جدول admin_members) مجاز است.'}
            </p>
            <button type="button" className="nx-adm-btn" onClick={onClose}>بازگشت</button>
          </div>
        ) : (
          <div className="nx-adm-layout">
            {/* Vertical Sidebar: 14 Tabs */}
            <aside className="nx-adm-sidebar" aria-label="تب‌های مدیریت">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={activeTab === t.id ? 'active' : ''}
                  onClick={() => { setActiveTab(t.id); setMapPreviewMode(false); }}
                >
                  <TabIcon name={t.icon} />
                  <span>{t.label}</span>
                </button>
              ))}
            </aside>

            {/* Central Content */}
            <main className="nx-adm-main">
              {authState.missingMigration && (
                <div className="nx-adm-banner" role="status">
                  حالت محدود: دسترسی مالک از مسیر جایگزین تأیید شده است، اما تابع اصلی تأیید دسترسی از API پاسخ نداده است. برای رفع مشکل، وضعیت RPC، مجوزها و schema cache بررسی می‌شود؛ مایگریشن قدیمی را دوباره اجرا نکنید.
                </div>
              )}
              {notice && (
                <div className={`nx-adm-notice ${notice.type === 'ok' ? 'is-ok' : 'is-err'}`} role="status">
                  {notice.text}
                </div>
              )}

              {/* 1. Dashboard */}
              {activeTab === 'dashboard' && (
                <div className="nx-adm-view">
                  {dashErr && <p className="nx-adm-err">{dashErr}</p>}
                  <div className="nx-adm-kpi-grid">
                    <div className="nx-adm-kpi"><small>کل بازیکنان</small><strong>{fmtNum(stats?.total_players)}</strong></div>
                    <div className="nx-adm-kpi is-live"><small>بازیکنان آنلاین</small><strong>{fmtNum(stats?.online_players)}</strong></div>
                    <div className="nx-adm-kpi"><small>ثبت‌نام‌های امروز</small><strong>{fmtNum(stats?.signups_today)}</strong></div>
                    <div className="nx-adm-kpi is-cyan"><small>مجموع پول در گردش</small><strong dir="ltr">{fmtUsd(stats?.total_money)}</strong></div>
                    <div className="nx-adm-kpi"><small>بازیکنان شاغل</small><strong>{fmtNum(stats?.employed_players)}</strong></div>
                    <div className="nx-adm-kpi"><small>بازیکنان بیکار</small><strong>{fmtNum(stats?.unemployed_players)}</strong></div>
                    <div className="nx-adm-kpi"><small>خانواده‌ها</small><strong>{fmtNum(stats?.families_count)}</strong></div>
                    <div className="nx-adm-kpi"><small>املاک ثبت‌شده</small><strong>{fmtNum(stats?.owned_properties_count)}</strong></div>
                  </div>
                  <div className="nx-adm-card">
                    <h3>آخرین اتفاقات مهم بازی</h3>
                    {stats?.recent_logs?.length ? (
                      <div className="nx-adm-log-list">
                        {stats.recent_logs.map((l) => (
                          <div className="nx-adm-log-row" key={l.id}>
                            <time>{fmtTime(l.created_at)}</time>
                            <span className="nx-adm-tag">{l.event_type}</span>
                            <p>{l.summary}</p>
                          </div>
                        ))}
                      </div>
                    ) : <p className="nx-adm-empty">هنوز رویدادی در جدول game_logs ثبت نشده است.</p>}
                  </div>
                </div>
              )}

              {/* 2. Players Management */}
              {activeTab === 'players' && (
                <div className="nx-adm-view">
                  {/* Required 2 independent KPI cards BEFORE search */}
                  <div className="nx-adm-kpi-grid is-two">
                    <div className="nx-adm-kpi is-cyan"><small>تعداد کل بازیکنان (حساب‌های ثبت‌شده)</small><strong>{fmtNum(stats?.total_players)}</strong></div>
                    <div className="nx-adm-kpi is-live"><small>تعداد بازیکنان آنلاین در لحظه</small><strong>{fmtNum(stats?.online_players)}</strong></div>
                  </div>

                  <form className="nx-adm-search-row" onSubmit={(e) => { e.preventDefault(); loadTabData('players'); }}>
                    <input
                      value={playerQuery}
                      onChange={(e) => setPlayerQuery(e.target.value)}
                      placeholder="جست‌وجو با نام کاربری، نام و نام خانوادگی یا شماره حساب ۶ رقمی…"
                    />
                    <button type="submit" className="nx-adm-btn">جست‌وجو</button>
                  </form>

                  {playersErr && <p className="nx-adm-err">{playersErr}</p>}

                  {selectedPlayerId && playerDetail ? (
                    <div className="nx-adm-card">
                      <div className="nx-adm-card-head">
                        <h3>پرونده بازیکن: {playerDetail.profile?.username || '—'}</h3>
                        <button type="button" className="nx-adm-top-btn" onClick={() => { setSelectedPlayerId(null); setPlayerDetail(null); }}>بازگشت به لیست</button>
                      </div>
                      <div className="nx-adm-detail-grid">
                        <span>نام کامل: <b>{playerDetail.profile?.full_name || '—'}</b></span>
                        <span>شماره حساب: <b dir="ltr">{playerDetail.profile?.bank_account_number || '—'}</b></span>
                        <span>موجودی: <b dir="ltr">{fmtUsd(playerDetail.walletBalance)}</b></span>
                        <span>سطح: <b>{fmtNum(playerDetail.profile?.level || 1)}</b></span>
                        <span>املاک: <b>{fmtNum(playerDetail.properties?.length)}</b></span>
                        <span>خودروها: <b>{fmtNum(playerDetail.vehicles?.length)}</b></span>
                        <span>مدارک: <b>{fmtNum(playerDetail.degrees?.length)}</b></span>
                        <span>وضعیت: <b>{playerDetail.profile?.is_banned ? 'مسدود' : 'فعال'}</b></span>
                      </div>

                      <form className="nx-adm-inline-form" onSubmit={submitModeration}>
                        <select value={modAction} onChange={(e) => setModAction(e.target.value)}>
                          <option value="warning">اخطار</option>
                          <option value="level_change">تغییر سطح</option>
                          <option value="temp_ban">مسدودسازی موقت</option>
                          <option value="perm_ban">مسدودسازی دائمی</option>
                          <option value="unban">رفع مسدودیت</option>
                        </select>
                        {modAction === 'level_change' && (
                          <input type="number" min="1" value={modLevel} onChange={(e) => setModLevel(e.target.value)} placeholder="سطح جدید" />
                        )}
                        {modAction === 'temp_ban' && (
                          <input type="number" min="1" value={modHours} onChange={(e) => setModHours(e.target.value)} placeholder="مدت (ساعت)" />
                        )}
                        <input value={modReason} onChange={(e) => setModReason(e.target.value)} placeholder="دلیل عملیات (الزامی)…" required />
                        <button type="submit" className="nx-adm-btn">ثبت عملیات</button>
                      </form>

                      {playerDetail.warnings?.length > 0 && (
                        <div className="nx-adm-log-list">
                          {playerDetail.warnings.map((w) => (
                            <div className="nx-adm-log-row" key={w.id}>
                              <time>{fmtTime(w.created_at)}</time>
                              <span className="nx-adm-tag">{w.action_type}</span>
                              <p>{w.reason}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="nx-adm-table-wrap">
                      <table className="nx-adm-table">
                        <thead><tr><th>نام کاربری</th><th>نام کامل</th><th>شماره حساب</th><th>سطح</th><th>موجودی</th><th>وضعیت</th><th>عملیات</th></tr></thead>
                        <tbody>
                          {players.map((p) => (
                            <tr key={p.id}>
                              <td>{p.username || '—'}</td>
                              <td>{p.full_name || '—'}</td>
                              <td dir="ltr">{p.bank_account_number || '—'}</td>
                              <td>{fmtNum(p.level)}</td>
                              <td dir="ltr">{fmtUsd(p.wallet_balance)}</td>
                              <td>{p.is_banned ? 'مسدود' : p.is_online ? 'آنلاین ●' : 'آفلاین'}</td>
                              <td><button type="button" className="nx-adm-mini-btn" onClick={() => openPlayer(p.id)}>مشاهده</button></td>
                            </tr>
                          ))}
                          {!players.length && <tr><td colSpan={7} className="nx-adm-empty">بازیکنی یافت نشد.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 3. Economy & Bank */}
              {activeTab === 'economy' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-card">
                    <h3>اصلاح موجودی حساب با ثبت دلیل و تأیید دومرحله‌ای</h3>
                    <form className="nx-adm-inline-form" onSubmit={submitWalletAdjust}>
                      <input value={walTargetId} onChange={(e) => { setWalTargetId(e.target.value); setWalConfirmStep(false); }} placeholder="شناسه کاربر (UUID)" required />
                      <input type="number" value={walDelta} onChange={(e) => { setWalDelta(e.target.value); setWalConfirmStep(false); }} placeholder="مقدار (+/-)" required />
                      <input value={walReason} onChange={(e) => { setWalReason(e.target.value); setWalConfirmStep(false); }} placeholder="دلیل دقیق تغییر (الزامی)" required />
                      <button type="submit" className={`nx-adm-btn ${walConfirmStep ? 'is-danger' : ''}`}>
                        {walConfirmStep ? 'تأیید نهایی عملیات مالی' : 'ثبت تغییر موجودی'}
                      </button>
                    </form>
                    <small className="nx-adm-hint">کارمزد فعلی انتقال وجه: {settings?.transfer_fee_percent ?? '—'}٪</small>
                  </div>

                  <div className="nx-adm-card">
                    <div className="nx-adm-card-head">
                      <h3>تراکنش‌های اخیر ({wallets.length} حساب فعال)</h3>
                      <label className="nx-adm-check">
                        <input type="checkbox" checked={suspiciousOnly} onChange={(e) => setSuspiciousOnly(e.target.checked)} />
                        <span>فقط تراکنش‌های مشکوک (≥ ۵۰,۰۰۰ دلار)</span>
                      </label>
                    </div>
                    <div className="nx-adm-log-list">
                      {filteredTx.map((t) => (
                        <div className="nx-adm-log-row" key={t.id}>
                          <time>{fmtTime(t.created_at)}</time>
                          <span className="nx-adm-tag">{t.transaction_type}</span>
                          <p dir="ltr">{fmtUsd(t.amount)} (bal: {fmtUsd(t.balance_after)})</p>
                        </div>
                      ))}
                      {!filteredTx.length && <p className="nx-adm-empty">تراکنشی یافت نشد.</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. Jobs */}
              {activeTab === 'jobs' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-table-wrap">
                    <table className="nx-adm-table">
                      <thead><tr><th>کد شغل</th><th>عنوان</th><th>دسته</th><th>حقوق روزانه</th><th>مدرک</th><th>ظرفیت</th><th>وضعیت</th></tr></thead>
                      <tbody>
                        {jobConfigs.map((j) => (
                          <tr key={j.job_id}>
                            <td>{j.job_id}</td>
                            <td>{j.title_fa}</td>
                            <td>{j.category}</td>
                            <td dir="ltr">{fmtUsd(j.daily_salary)}</td>
                            <td>{j.required_degree || '—'}</td>
                            <td>{fmtNum(j.capacity)}</td>
                            <td>{j.active ? 'فعال' : 'غیرفعال'}</td>
                          </tr>
                        ))}
                        {!jobConfigs.length && <tr><td colSpan={7} className="nx-adm-empty">تنظیمات شغلی در admin_job_configs یافت نشد.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 5. Properties & Live Map */}
              {activeTab === 'properties' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-card-head">
                    <h3>ساختمان‌های شهر ({fmtNum(mapData.buildings.length)}) · واحدهای ثبت‌شده ({fmtNum(mapData.units.length)})</h3>
                    <button type="button" className="nx-adm-btn" onClick={() => setMapPreviewMode(true)}>باز کردن مپ زنده سه‌بعدی</button>
                  </div>
                  <div className="nx-adm-table-wrap">
                    <table className="nx-adm-table">
                      <thead><tr><th>نام ساختمان</th><th>نوع</th><th>طبقات</th><th>خیابان / محله</th><th>واحد مالک‌دار</th></tr></thead>
                      <tbody>
                        {mapData.buildings.map((b) => {
                          const ownedCnt = mapData.units.filter((u) => u.building_id === b.id && u.owner_id).length;
                          return (
                            <tr key={b.id} className={selectedBuildingId === b.id ? 'is-selected' : ''} onClick={() => setSelectedBuildingId(b.id)}>
                              <td>{b.name}</td>
                              <td>{b.building_type}</td>
                              <td>{fmtNum(b.floors)}</td>
                              <td>{b.neighborhood || '—'}</td>
                              <td>{fmtNum(ownedCnt)}</td>
                            </tr>
                          );
                        })}
                        {!mapData.buildings.length && <tr><td colSpan={5} className="nx-adm-empty">ساختمانی یافت نشد.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 6. Vehicles */}
              {activeTab === 'vehicles' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-table-wrap">
                    <table className="nx-adm-table">
                      <thead><tr><th>مدل</th><th>پلاک</th><th>قیمت پایه</th><th>سلامت</th><th>وضعیت</th></tr></thead>
                      <tbody>
                        {vehicles.map((v) => (
                          <tr key={v.id}>
                            <td>{v.make_model}</td>
                            <td dir="ltr">{v.plate || '—'}</td>
                            <td dir="ltr">{fmtUsd(v.base_price)}</td>
                            <td>{v.condition_percent ?? '—'}%</td>
                            <td>{v.status || '—'}</td>
                          </tr>
                        ))}
                        {!vehicles.length && <tr><td colSpan={5} className="nx-adm-empty">خودرویی ثبت نشده است.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 7. Police & Security */}
              {activeTab === 'police' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-table-wrap">
                    <table className="nx-adm-table">
                      <thead><tr><th>شناسه بازیکن</th><th>شغل</th><th>سطح</th><th>سابقه کیفری</th><th>وضعیت زندان</th></tr></thead>
                      <tbody>
                        {policeRows.map((r) => (
                          <tr key={r.user_id}>
                            <td dir="ltr">{String(r.user_id).slice(0, 8)}…</td>
                            <td>{r.career_id || 'بیکار'}</td>
                            <td>{fmtNum(r.career_rank)}</td>
                            <td>{r.criminal_record ? 'دارد ⚠' : 'پاک'}</td>
                            <td>{r.jailed_until && new Date(r.jailed_until) > new Date() ? fmtTime(r.jailed_until) : 'آزاد'}</td>
                          </tr>
                        ))}
                        {!policeRows.length && <tr><td colSpan={5} className="nx-adm-empty">پرونده‌ای یافت نشد.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 8. Families */}
              {activeTab === 'families' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-table-wrap">
                    <table className="nx-adm-table">
                      <thead><tr><th>نام خانواده</th><th>تخصص</th><th>تاریخ تشکیل</th></tr></thead>
                      <tbody>
                        {families.map((f) => (
                          <tr key={f.id}>
                            <td>{f.name}</td>
                            <td>{f.criminal_specialty || 'عادی'}</td>
                            <td>{fmtTime(f.created_at)}</td>
                          </tr>
                        ))}
                        {!families.length && <tr><td colSpan={3} className="nx-adm-empty">خانواده‌ای ثبت نشده است.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 9. Reports */}
              {activeTab === 'reports' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-log-list">
                    {reports.map((r) => (
                      <div className="nx-adm-card nx-adm-report-row" key={r.id}>
                        <div>
                          <span className="nx-adm-tag">{r.category}</span>
                          <b>{r.description}</b>
                          <small>{fmtTime(r.created_at)} · وضعیت: {r.status}</small>
                        </div>
                        <div className="nx-adm-btn-group">
                          <button type="button" className="nx-adm-mini-btn" onClick={() => updateReportStatus(r.id, 'reviewing')}>بررسی</button>
                          <button type="button" className="nx-adm-mini-btn is-ok" onClick={() => updateReportStatus(r.id, 'resolved')}>حل شد</button>
                          <button type="button" className="nx-adm-mini-btn is-danger" onClick={() => updateReportStatus(r.id, 'rejected')}>رد</button>
                        </div>
                      </div>
                    ))}
                    {!reports.length && <p className="nx-adm-empty">گزارش یا شکایتی ثبت نشده است.</p>}
                  </div>
                </div>
              )}

              {/* 10. Events & Announcements */}
              {activeTab === 'events' && (
                <div className="nx-adm-view">
                  <form className="nx-adm-card nx-adm-inline-form" onSubmit={createCityEvent}>
                    <select value={newEventType} onChange={(e) => setNewEventType(e.target.value)}>
                      <option value="announcement">پیام همگانی</option>
                      <option value="group_message">پیام گروهی</option>
                      <option value="city_event">رویداد شهری</option>
                    </select>
                    <input value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder="عنوان" required />
                    <input value={newEventMsg} onChange={(e) => setNewEventMsg(e.target.value)} placeholder="متن اطلاعیه / رویداد" required />
                    <input type="number" min="0" value={newEventReward} onChange={(e) => setNewEventReward(e.target.value)} placeholder="پاداش ($)" />
                    <button type="submit" className="nx-adm-btn">ثبت</button>
                  </form>
                  <div className="nx-adm-log-list">
                    {cityEvents.map((ev) => (
                      <div className="nx-adm-log-row" key={ev.id}>
                        <time>{fmtTime(ev.starts_at)}</time>
                        <span className="nx-adm-tag">{ev.event_type}</span>
                        <p><b>{ev.title}:</b> {ev.message} {Number(ev.reward_amount) > 0 ? `(${fmtUsd(ev.reward_amount)})` : ''}</p>
                      </div>
                    ))}
                    {!cityEvents.length && <p className="nx-adm-empty">رویدادی ثبت نشده است.</p>}
                  </div>
                </div>
              )}

              {/* 11. System Settings */}
              {activeTab === 'settings' && (
                <form className="nx-adm-card nx-adm-settings-form" onSubmit={submitSettings}>
                  <h3>تنظیمات مرکزی اقتصاد و بازی</h3>
                  {settings ? (
                    <>
                      <div className="nx-adm-detail-grid">
                        <label>کارمزد انتقال وجه (%)<input type="number" step="0.1" value={settings.transfer_fee_percent ?? 0} onChange={(e) => setSettings((s) => ({ ...s, transfer_fee_percent: e.target.value }))} /></label>
                        <label>ضریب هزینه خدمات<input type="number" step="0.1" value={settings.service_fee_multiplier ?? 1} onChange={(e) => setSettings((s) => ({ ...s, service_fee_multiplier: e.target.value }))} /></label>
                        <label>ضریب پاداش مشاغل<input type="number" step="0.1" value={settings.job_reward_multiplier ?? 1} onChange={(e) => setSettings((s) => ({ ...s, job_reward_multiplier: e.target.value }))} /></label>
                      </div>
                      <div className="nx-adm-toggle-row">
                        <label><input type="checkbox" checked={Boolean(settings.gun_shop_enabled)} onChange={(e) => setSettings((s) => ({ ...s, gun_shop_enabled: e.target.checked }))} />گان‌شاپ فعال</label>
                        <label><input type="checkbox" checked={Boolean(settings.registration_enabled)} onChange={(e) => setSettings((s) => ({ ...s, registration_enabled: e.target.checked }))} />ثبت‌نام باز</label>
                        <label><input type="checkbox" checked={Boolean(settings.maintenance_mode)} onChange={(e) => setSettings((s) => ({ ...s, maintenance_mode: e.target.checked }))} />حالت تعمیرات</label>
                      </div>
                      <div className="nx-adm-inline-form">
                        <input value={settingsReason} onChange={(e) => setSettingsReason(e.target.value)} placeholder="دلیل تغییر تنظیمات (الزامی)…" required />
                        <button type="submit" className="nx-adm-btn">ذخیره تنظیمات</button>
                      </div>
                    </>
                  ) : <p className="nx-adm-empty">در حال دریافت تنظیمات…</p>}
                </form>
              )}

              {/* 12. Admins & Audit Logs */}
              {activeTab === 'admins' && (
                <div className="nx-adm-view">
                  {authState.isSuperAdmin && (
                    <form className="nx-adm-card nx-adm-inline-form" onSubmit={submitAddAdmin}>
                      <input type="email" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} placeholder="ایمیل کاربر برای نقش ادمین" required />
                      <select value={newAdminRole} onChange={(e) => setNewAdminRole(e.target.value)}>
                        <option value="administrator">{roleLabels.administrator}</option>
                        <option value="moderator">{roleLabels.moderator}</option>
                        <option value="support">{roleLabels.support}</option>
                      </select>
                      <input value={newAdminReason} onChange={(e) => setNewAdminReason(e.target.value)} placeholder="دلیل / یادداشت" />
                      <button type="submit" className="nx-adm-btn">افزودن / ویرایش ادمین</button>
                    </form>
                  )}
                  <div className="nx-adm-card">
                    <h3>اعضای تیم مدیریت ({fmtNum(adminMembers.length)})</h3>
                    <div className="nx-adm-log-list">
                      {adminMembers.map((m) => (
                        <div className="nx-adm-log-row" key={m.user_id}>
                          <span className="nx-adm-tag">{m.role}</span>
                          <p dir="ltr">{String(m.user_id).slice(0, 8)}… {m.is_owner ? '· مالک محافظت‌شده' : ''}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="nx-adm-card">
                    <h3>تاریخچه غیرقابل‌دست‌کاری فعالیت ادمین‌ها (Admin Audit Logs)</h3>
                    <div className="nx-adm-log-list">
                      {auditLogs.map((a) => (
                        <div className="nx-adm-log-row" key={a.id}>
                          <time>{fmtTime(a.created_at)}</time>
                          <span className="nx-adm-tag">{a.action}</span>
                          <p>{a.admin_email || '—'} · {a.reason}</p>
                        </div>
                      ))}
                      {!auditLogs.length && <p className="nx-adm-empty">فعالیتی ثبت نشده است.</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* 13. Game Logs (strictly separate from Admin Audit Logs) */}
              {activeTab === 'logs' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-search-row">
                    <select value={logType} onChange={(e) => { setLogType(e.target.value); setLogPage(1); }}>
                      <option value="">همه رویدادها</option>
                      <option value="login">ورود به شهر</option>
                      <option value="signup">ثبت‌نام</option>
                      <option value="admin_action">عملیات مدیریتی</option>
                      <option value="part_time_job_reward">پاداش شغل</option>
                      <option value="property_purchase">خرید ملک</option>
                    </select>
                    <input value={logSearch} onChange={(e) => setLogSearch(e.target.value)} placeholder="جست‌وجو نام بازیکن یا شرح…" />
                    <input type="date" value={logDateFrom} onChange={(e) => setLogDateFrom(e.target.value)} />
                    <input type="date" value={logDateTo} onChange={(e) => setLogDateTo(e.target.value)} />
                    <button type="button" className="nx-adm-btn" onClick={() => loadTabData('logs')}>اعمال فیلتر</button>
                  </div>
                  {logErr && <p className="nx-adm-err">{logErr}</p>}
                  <div className="nx-adm-log-list is-dense">
                    {gameLogs.map((l) => (
                      <div className="nx-adm-log-row" key={l.id}>
                        <time>{fmtTime(l.created_at)}</time>
                        <b>{l.actor_name || 'SYSTEM'}</b>
                        <span className="nx-adm-tag">{l.event_type}</span>
                        <p>{l.summary}</p>
                      </div>
                    ))}
                    {!gameLogs.length && <p className="nx-adm-empty">گزارشی با این فیلتر یافت نشد.</p>}
                  </div>
                  <div className="nx-adm-pager">
                    <button type="button" disabled={logPage <= 1} onClick={() => setLogPage((p) => Math.max(1, p - 1))}>قبلی</button>
                    <span>صفحه {fmtNum(logPage)} · مجموع {fmtNum(logTotal)}</span>
                    <button type="button" disabled={logPage * 25 >= logTotal} onClick={() => setLogPage((p) => p + 1)}>بعدی</button>
                  </div>
                </div>
              )}

              {/* 14. Economy Analytics */}
              {activeTab === 'analytics' && (
                <div className="nx-adm-view">
                  <div className="nx-adm-range-bar">
                    {[['24h', '۲۴ ساعت'], ['7d', '۷ روز'], ['30d', '۳۰ روز'], ['all', 'کل تاریخچه']].map(([id, label]) => (
                      <button key={id} type="button" className={ecoRange === id ? 'active' : ''} onClick={() => setEcoRange(id)}>{label}</button>
                    ))}
                  </div>
                  {ecoErr && <p className="nx-adm-err">{ecoErr}</p>}
                  <div className="nx-adm-kpi-grid">
                    <div className="nx-adm-kpi"><small>موجودی حساب‌های بانکی</small><strong dir="ltr">{fmtUsd(ecoData?.bank_balance_total)}</strong></div>
                    <div className="nx-adm-kpi"><small>پول نقد (جداگانه)</small><strong dir="ltr">{fmtUsd(ecoData?.cash_total)}</strong></div>
                    <div className="nx-adm-kpi is-cyan"><small>کل پول در گردش (بدون دوبارشماری)</small><strong dir="ltr">{fmtUsd(ecoData?.total_money_supply)}</strong></div>
                    <div className="nx-adm-kpi is-live"><small>درآمد تولیدشده از مشاغل</small><strong dir="ltr">{fmtUsd(ecoData?.job_income_minted)}</strong></div>
                    <div className="nx-adm-kpi"><small>کارمزدهای بانکی</small><strong dir="ltr">{fmtUsd(ecoData?.bank_fees_total)}</strong></div>
                    <div className="nx-adm-kpi"><small>پول خارج‌شده از چرخه</small><strong dir="ltr">{fmtUsd(ecoData?.money_removed_total)}</strong></div>
                  </div>
                  <div className="nx-adm-card">
                    <h3>روند واقعی پول در گردش شهر (انتقال‌های بین‌بازیکنی به‌عنوان تولید پول محسوب نمی‌شوند)</h3>
                    <EconomyLineChart series={ecoData?.series || []} />
                  </div>
                </div>
              )}

              {activeTab === 'products' && (
                <AdminProductsTab onNotice={setNotice} />
              )}

              <footer className="nx-adm-foot">
                <span>آخرین به‌روزرسانی: {lastUpdated ? fmtTime(lastUpdated.toISOString()) : '—'}</span>
                <span>امنیت: احراز هویت و بررسی مجوز سمت سرور (RBAC)</span>
              </footer>
            </main>
          </div>
        )}
      </section>
    </div>
  );
}
