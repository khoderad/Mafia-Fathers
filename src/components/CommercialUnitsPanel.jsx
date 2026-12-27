import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../supabaseClient';
import { formatMoney } from '../services/playerData.js';
import CommercialCutaway3D from './CommercialCutaway3D.jsx';
import {
  COMMERCIAL_BUSINESS_TYPES,
  DECOR_ACCENT_PRESETS,
  DECOR_STYLE_PRESETS,
  activateCommercialBusiness,
  buyResaleCommercialUnit,
  getBusinessMeta,
  getUnitStatus,
  listCommercialUnitForSale,
  loadCommercialUnits,
  loadPlayerCommercialSummary,
  loadUnitHistory,
  pauseCommercialBusiness,
  purchaseCommercialUnit,
  transferCommercialDeed,
  updateCommercialDecor,
} from '../services/commercialUnitsData.js';

function floorLabelFa(floorNum) {
  if (floorNum === 1) return 'همکف';
  return `طبقه ${formatMoney(floorNum - 1, true)}`;
}

// Build read-only structural shell preview when a commercial building on the map has no DB rows yet
function buildShellPreviewUnits(building, floors) {
  const arr = [];
  const total = Math.max(1, Math.min(6, Number(floors) || 4));
  for (let f = 1; f <= total; f += 1) {
    for (let s = 1; s <= 2; s += 1) {
      arr.push({
        id: `preview-${building?.id || 'com'}-${f}-${s}`,
        isPreviewShell: true,
        floor_number: f,
        unit_number: `${f - 1}0${s}`,
        area_sqm: 80 + (f - 1) * 10,
        price: 10000000 + f * 800000,
        owner_id: null,
        business_status: 'for_sale',
        business_type: null,
        business_name: null,
        business_level: 1,
        business_xp: 0,
        daily_income: 0,
        staff_count: 0,
        for_sale_price: null,
        decor_config: {},
      });
    }
  }
  return arr;
}

const HISTORY_LABELS = {
  purchase: 'خرید اولیه',
  resale: 'خرید و فروش بین بازیکنان',
  deed_transfer: 'انتقال سند',
  business_start: 'راه‌اندازی کسب‌وکار',
  business_close: 'تعطیلی موقت کسب‌وکار',
  decor_update: 'به‌روزرسانی دکوراسیون',
  list_for_sale: 'ثبت آگهی فروش',
  cancel_listing: 'لغو آگهی فروش',
};

export default function CommercialUnitsPanel({
  building,
  buildingType = 'shop',
  session,
  fa = true,
  onClose,
  onOpenMyJob,
  onOpenDirectory,
  onRefreshParent,
}) {
  const userId = session?.user?.id || null;
  const totalFloors = Math.max(1, Number(building?.floors) || (buildingType === 'realtor' ? 4 : buildingType === 'taxi' ? 3 : 4));

  const [units, setUnits] = useState([]);
  const [schemaReady, setSchemaReady] = useState(true);
  const [isShellPreview, setIsShellPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState({ bankBalance: 0, cashBalance: 0, stores: 0, taxis: 0, realtors: 0 });
  const [selectedUnitId, setSelectedUnitId] = useState(null);
  const [selectedFloor, setSelectedFloor] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [notice, setNotice] = useState(null); // { type, text }

  // Sub-modals: null | 'activate' | 'decor' | 'ownership' | 'pause' | 'buy' | 'resale_buy'
  const [modal, setModal] = useState(null);
  const [ownershipTab, setOwnershipTab] = useState('list'); // 'list' | 'transfer' | 'history'
  const [bizType, setBizType] = useState(buildingType === 'taxi' ? 'taxi' : buildingType === 'realtor' ? 'realtor' : 'fashion');
  const [bizName, setBizName] = useState('');
  const [decorAccent, setDecorAccent] = useState('cyan');
  const [decorStyle, setDecorStyle] = useState('modern');
  const [askingPrice, setAskingPrice] = useState('');
  const [recipientInput, setRecipientInput] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [modalErr, setModalErr] = useState('');

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, sRes] = await Promise.all([
        building?.id ? loadCommercialUnits(building) : Promise.resolve({ units: [], schemaReady: false }),
        userId ? loadPlayerCommercialSummary(userId) : Promise.resolve({ bankBalance: 0, cashBalance: 0, stores: 0, taxis: 0, realtors: 0 }),
      ]);
      setSummary(sRes);
      setSchemaReady(Boolean(uRes.schemaReady));
      if (uRes.units.length > 0) {
        setUnits(uRes.units);
        setIsShellPreview(false);
        setSelectedUnitId((prev) => (prev && uRes.units.some((x) => x.id === prev) ? prev : uRes.units[0].id));
      } else {
        const shell = buildShellPreviewUnits(building, totalFloors);
        setUnits(shell);
        setIsShellPreview(true);
        setSelectedUnitId((prev) => (prev && shell.some((x) => x.id === prev) ? prev : shell[0]?.id || null));
      }
    } finally {
      setLoading(false);
    }
  }, [building, totalFloors, userId]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) || units[0] || null,
    [units, selectedUnitId]
  );

  // Live preview of decor changes while the decor modal is open
  const displayUnits = useMemo(() => {
    if (modal !== 'decor' || !selectedUnit) return units;
    return units.map((u) => (
      u.id === selectedUnit.id
        ? { ...u, decor_config: { ...(u.decor_config || {}), accent: decorAccent, style: decorStyle } }
        : u
    ));
  }, [units, modal, selectedUnit, decorAccent, decorStyle]);

  const stats = useMemo(() => {
    let free = 0;
    let inactive = 0;
    let active = 0;
    units.forEach((u) => {
      const s = getUnitStatus(u);
      if (s === 'active') active += 1;
      else if (s === 'owned_inactive') inactive += 1;
      else free += 1;
    });
    return { total: units.length, free, inactive, active };
  }, [units]);

  const filteredFloors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const allFloors = Array.from({ length: totalFloors }, (_, idx) => totalFloors - idx);
    if (!q) return allFloors;
    return allFloors.filter((f) =>
      floorLabelFa(f).includes(q) ||
      units.some((u) => Number(u.floor_number) === f && (
        String(u.unit_number).toLowerCase().includes(q) ||
        String(u.business_name || '').toLowerCase().includes(q) ||
        String(u.owner_username || '').toLowerCase().includes(q)
      ))
    );
  }, [searchTerm, totalFloors, units]);

  const activeJobCount = summary.stores + summary.taxis + summary.realtors;

  function openModal(kind) {
    setModalErr('');
    setLookupResult(null);
    if (kind === 'activate') {
      setBizType(selectedUnit?.business_type || (buildingType === 'taxi' ? 'taxi' : buildingType === 'realtor' ? 'realtor' : 'fashion'));
      setBizName(selectedUnit?.business_name || '');
      setDecorAccent(selectedUnit?.decor_config?.accent || 'cyan');
      setDecorStyle(selectedUnit?.decor_config?.style || 'modern');
    } else if (kind === 'decor') {
      setDecorAccent(selectedUnit?.decor_config?.accent || 'cyan');
      setDecorStyle(selectedUnit?.decor_config?.style || 'modern');
    } else if (kind === 'ownership') {
      setOwnershipTab('list');
      setAskingPrice(selectedUnit?.for_sale_price ? String(selectedUnit.for_sale_price) : String(selectedUnit?.price || ''));
      setRecipientInput('');
      if (selectedUnit && !selectedUnit.isPreviewShell) {
        loadUnitHistory(selectedUnit.id).then(setHistoryRows);
      } else {
        setHistoryRows([]);
      }
    }
    setModal(kind);
  }

  async function handleBuyVacant() {
    if (!selectedUnit || selectedUnit.isPreviewShell) return;
    setBusy(true);
    setModalErr('');
    const res = await purchaseCommercialUnit(selectedUnit.id, fa);
    setBusy(false);
    if (!res.ok) { setModalErr(res.error); return; }
    setModal(null);
    setNotice({ type: 'ok', text: fa ? `واحد ${selectedUnit.unit_number} از حساب بانکی شما خریداری شد (وضعیت: خریداری‌شده - غیرفعال).` : 'Unit purchased!' });
    await refreshAll();
    if (onRefreshParent) await onRefreshParent();
  }

  async function handleBuyResale() {
    if (!selectedUnit || selectedUnit.isPreviewShell) return;
    setBusy(true);
    setModalErr('');
    const res = await buyResaleCommercialUnit(selectedUnit.id, fa);
    setBusy(false);
    if (!res.ok) { setModalErr(res.error); return; }
    setModal(null);
    setNotice({ type: 'ok', text: fa ? `واحد ${selectedUnit.unit_number} با موفقیت به نام شما منتقل شد. اکنون می‌توانید کسب‌وکار خود را راه‌اندازی کنید.` : 'Resale unit purchased!' });
    await refreshAll();
    if (onRefreshParent) await onRefreshParent();
  }

  async function handleActivate(e) {
    e.preventDefault();
    if (!selectedUnit || selectedUnit.isPreviewShell) return;
    setBusy(true);
    setModalErr('');
    const res = await activateCommercialBusiness(
      selectedUnit.id, bizType, bizName,
      { accent: decorAccent, style: decorStyle }, fa
    );
    setBusy(false);
    if (!res.ok) { setModalErr(res.error); return; }
    setModal(null);
    setNotice({ type: 'ok', text: fa ? `کسب‌وکار «${bizName.trim()}» راه‌اندازی شد و دکوراسیون سه‌بعدی واحد به‌روزرسانی گردید.` : 'Business activated!' });
    await refreshAll();
    if (onRefreshParent) await onRefreshParent();
  }

  async function handleSaveDecor() {
    if (!selectedUnit || selectedUnit.isPreviewShell) return;
    setBusy(true);
    setModalErr('');
    const res = await updateCommercialDecor(selectedUnit.id, { accent: decorAccent, style: decorStyle }, fa);
    setBusy(false);
    if (!res.ok) { setModalErr(res.error); return; }
    setModal(null);
    setNotice({ type: 'ok', text: fa ? 'دکوراسیون و تجهیزات سه‌بعدی واحد ذخیره شد.' : 'Decor saved!' });
    await refreshAll();
  }

  async function handlePauseBusiness() {
    if (!selectedUnit || selectedUnit.isPreviewShell) return;
    setBusy(true);
    setModalErr('');
    const res = await pauseCommercialBusiness(selectedUnit.id, fa);
    setBusy(false);
    if (!res.ok) { setModalErr(res.error); return; }
    setModal(null);
    setNotice({ type: 'ok', text: fa ? 'کسب‌وکار موقتاً تعطیل شد. مالکیت، سطح و XP شما حفظ شد و واحد به حالت غیرفعال برگشت.' : 'Business paused.' });
    await refreshAll();
    if (onRefreshParent) await onRefreshParent();
  }

  async function handleListForSale(priceOrNull) {
    if (!selectedUnit || selectedUnit.isPreviewShell) return;
    setBusy(true);
    setModalErr('');
    const res = await listCommercialUnitForSale(selectedUnit.id, priceOrNull, fa);
    setBusy(false);
    if (!res.ok) { setModalErr(res.error); return; }
    setModal(null);
    setNotice({
      type: 'ok',
      text: priceOrNull
        ? (fa ? `واحد با قیمت $${formatMoney(priceOrNull, false)} برای فروش ثبت شد.` : 'Listed for sale.')
        : (fa ? 'آگهی فروش لغو شد.' : 'Listing cancelled.'),
    });
    await refreshAll();
  }

  async function handleLookupRecipient() {
    const clean = recipientInput.trim().replace(/^@+/, '');
    if (!clean || !supabase) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('lookup_player_for_deed_v1', { p_identifier: clean });
    setBusy(false);
    if (error || !data) {
      setLookupResult({ ok: false, error: fa ? 'بازیکن مقصد یافت نشد.' : 'Player not found.' });
      return;
    }
    if (data.is_self) {
      setLookupResult({ ok: false, error: fa ? 'نمی‌توانید به حساب خودتان انتقال دهید.' : 'Cannot transfer to self.' });
      return;
    }
    setLookupResult({ ok: true, data });
  }

  async function handleTransferDeed(e) {
    e.preventDefault();
    if (!selectedUnit || selectedUnit.isPreviewShell) return;
    setBusy(true);
    setModalErr('');
    const res = await transferCommercialDeed(selectedUnit.id, recipientInput, fa);
    setBusy(false);
    if (!res.ok) { setModalErr(res.error); return; }
    setModal(null);
    setNotice({ type: 'ok', text: fa ? `سند واحد ${selectedUnit.unit_number} به @${res.data?.new_owner_username} منتقل شد.` : 'Deed transferred.' });
    await refreshAll();
    if (onRefreshParent) await onRefreshParent();
  }

  const selStatus = selectedUnit ? getUnitStatus(selectedUnit) : 'for_sale';
  const selMeta = getBusinessMeta(selectedUnit?.business_type);
  const isOwner = Boolean(selectedUnit?.owner_id && userId && selectedUnit.owner_id === userId);
  const buildingTitle = building?.name || (buildingType === 'taxi' ? 'ساختمان تاکسی‌رانی نکسورا' : buildingType === 'realtor' ? 'برج مشاور املاک نکسورا' : buildingType === 'gunshop' ? 'مجتمع گان‌شاپ نکسورا' : 'برج تجاری نکسورا');
  const buildingAddr = building?.city_streets?.label || building?.neighborhood || (fa ? 'مرکز شهر' : 'Downtown');
  const playerName = session?.user?.user_metadata?.username || session?.user?.email?.split('@')[0] || 'Player';

  return (
    <div className="nx-com-overlay" role="dialog" aria-modal="true" aria-label={buildingTitle}>
      {/* Top Bar matching reference image */}
      <header className="nx-com-topbar">
        <div className="nx-com-brand">
          <div className="nx-com-brand-badge" aria-hidden="true">🏙️</div>
          <div className="nx-com-brand-copy">
            <strong>NEXORA CITY</strong>
            <span>Three.js View | {fa ? `واحدهای تجاری - ${buildingTitle}` : `Commercial Units - ${buildingTitle}`}</span>
          </div>
        </div>

        <div className="nx-com-top-right">
          <span className="nx-com-stat-chip">{playerName}</span>
          <span className="nx-com-stat-chip is-gold">
            <strong><bdi dir="ltr">${formatMoney(summary.bankBalance, false)}</bdi></strong>
            <span>{fa ? 'بانکی' : 'BANK'}</span>
          </span>
          <span className="nx-com-stat-chip">
            {fa ? `کسب‌وکارهای فعال: ${formatMoney(activeJobCount, true)}` : `Active: ${activeJobCount}`}
          </span>
          {onOpenDirectory && (
            <button type="button" className="nx-com-back-btn" onClick={onOpenDirectory}>
              {fa ? 'دایرکتوری' : 'Directory'}
            </button>
          )}
          <button type="button" className="nx-com-back-btn" onClick={onClose}>
            <span>‹</span>
            <span>{fa ? 'بازگشت به نقشه' : 'Back to Map'}</span>
          </button>
        </div>
      </header>

      {(isShellPreview || !schemaReady) && (
        <div className="nx-com-banner is-warn">
          {!schemaReady
            ? (fa
              ? 'اطلاعات واحدهای این ساختمان از دیتابیس دریافت نشد؛ اتصال سرور و دسترسی به جدول واحدها را بررسی کنید.'
              : 'Units for this building could not be loaded from the database. Check the server connection and unit-table access.')
            : (fa
              ? 'این ساختمان فعلاً در حالت پیش‌نمایش است؛ هنوز واحد قابل‌مدیریتی برای آن در دیتابیس ثبت نشده است.'
              : 'This building is in preview mode because no manageable units are currently registered for it.')}
        </div>
      )}
      {notice && (
        <div className={`nx-com-banner ${notice.type === 'ok' ? 'is-ok' : notice.type === 'err' ? 'is-err' : 'is-warn'}`}>
          {notice.text}
        </div>
      )}

      {/* 3-Column Reference Workspace */}
      <div className="nx-com-body">
        {/* LEFT SIDEBAR: Building Stats, Floors, Search & Legend */}
        <aside className="nx-com-side">
          <div className="nx-com-glass-card">
            <h2 className="nx-com-bldg-title">{buildingTitle}</h2>
            <p className="nx-com-bldg-sub">{buildingAddr}</p>
            <div className="nx-com-kv-list">
              <div className="nx-com-kv"><span>{fa ? 'کل واحدها:' : 'Total:'}</span><strong>{formatMoney(stats.total, fa)}</strong></div>
              <div className="nx-com-kv"><span>{fa ? 'واحدهای آزاد:' : 'Vacant:'}</span><strong>{formatMoney(stats.free, fa)}</strong></div>
              <div className="nx-com-kv"><span>{fa ? 'غیرفعال:' : 'Inactive:'}</span><strong>{formatMoney(stats.inactive, fa)}</strong></div>
              <div className="nx-com-kv"><span>{fa ? 'کسب‌وکار فعال:' : 'Active:'}</span><strong>{formatMoney(stats.active, fa)}</strong></div>
            </div>

            <div className="nx-com-floor-list">
              {filteredFloors.map((f) => {
                const isActive = selectedFloor === f || (!selectedFloor && Number(selectedUnit?.floor_number) === f);
                return (
                  <button
                    key={f}
                    type="button"
                    className={`nx-com-floor-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => {
                      setSelectedFloor(f);
                      const first = units.find((u) => Number(u.floor_number) === f);
                      if (first) setSelectedUnitId(first.id);
                    }}
                  >
                    {floorLabelFa(f)}{isActive ? (fa ? ' (انتخاب شده)' : ' *') : ''}
                  </button>
                );
              })}
            </div>

            <input
              type="search"
              className="nx-com-search"
              placeholder={fa ? 'جستجوی واحد...' : 'Search unit...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="nx-com-glass-card">
            <div className="nx-com-legend">
              <div className="nx-com-legend-row"><span className="nx-com-dot is-for_sale" /><span>{fa ? 'آزاد و فروشی' : 'For Sale'}</span></div>
              <div className="nx-com-legend-row"><span className="nx-com-dot is-owned_inactive" /><span>{fa ? 'خریداری‌شده - غیرفعال' : 'Owned - Inactive'}</span></div>
              <div className="nx-com-legend-row"><span className="nx-com-dot is-active" /><span>{fa ? 'کسب‌وکار فعال' : 'Active Business'}</span></div>
            </div>
            <div className="nx-com-kv-list">
              <div className="nx-com-kv"><span>{fa ? 'فروشگاه‌ها:' : 'Stores:'}</span><strong>{summary.stores}/3</strong></div>
              <div className="nx-com-kv"><span>{fa ? 'تاکسی‌رانی:' : 'Taxi:'}</span><strong>{summary.taxis}/3</strong></div>
              <div className="nx-com-kv"><span>{fa ? 'املاک:' : 'Realtor:'}</span><strong>{summary.realtors}/3</strong></div>
            </div>
          </div>
        </aside>

        {/* CENTER: Real Interactive Three.js 3D Isometric Cutaway Building */}
        <CommercialCutaway3D
          floors={totalFloors}
          units={displayUnits}
          selectedUnitId={selectedUnitId}
          selectedFloor={selectedFloor}
          fa={fa}
          onSelectUnit={(id) => {
            setSelectedUnitId(id);
            const found = units.find((u) => u.id === id);
            if (found) setSelectedFloor(Number(found.floor_number));
          }}
        />

        {/* RIGHT INSPECTOR: Selected Unit Details & Actions */}
        <aside className="nx-com-side">
          <div className="nx-com-glass-card">
            {loading ? (
              <p className="nx-com-bldg-sub">{fa ? 'در حال بارگذاری واحدها…' : 'Loading units…'}</p>
            ) : !selectedUnit ? (
              <p className="nx-com-bldg-sub">{fa ? 'یک واحد را انتخاب کنید.' : 'Select a unit.'}</p>
            ) : (
              <>
                <div className="nx-com-inspector-head">
                  <h3>{fa ? 'جزئیات واحد انتخابی' : 'Selected Unit'}</h3>
                  <div className="nx-com-inspector-unit">
                    {fa ? `واحد ${selectedUnit.unit_number} (${floorLabelFa(Number(selectedUnit.floor_number))})` : `Unit ${selectedUnit.unit_number}`}
                  </div>
                  <div className="nx-com-inspector-type">
                    {selStatus === 'active'
                      ? (selectedUnit.business_name || selMeta.labelFa)
                      : selStatus === 'owned_inactive'
                        ? (fa ? 'آماده راه‌اندازی کسب‌وکار' : 'Ready to launch')
                        : (fa ? 'فضای تجاری خالی' : 'Empty Commercial Shell')}
                  </div>
                  <span className={`nx-com-status-pill is-${selStatus}`}>
                    {selStatus === 'active' ? (fa ? '✓ کسب‌وکار فعال' : 'Active') : selStatus === 'owned_inactive' ? (fa ? '● غیرفعال' : 'Inactive') : (fa ? '● آزاد و فروشی' : 'For Sale')}
                  </span>
                </div>

                <div className="nx-com-kv-list">
                  <div className="nx-com-kv"><span>{fa ? 'مالک:' : 'Owner:'}</span><strong>{selectedUnit.owner_username || (fa ? 'بدون مالک' : 'None')}</strong></div>
                  <div className="nx-com-kv"><span>{fa ? 'مساحت:' : 'Area:'}</span><strong>{fa ? `${formatMoney(selectedUnit.area_sqm || 85, true)} متر مربع` : `${selectedUnit.area_sqm || 85} m²`}</strong></div>
                  <div className="nx-com-kv"><span>{fa ? 'نوع فعالیت:' : 'Activity:'}</span><strong>{selectedUnit.business_type ? selMeta.shortFa : '—'}</strong></div>
                  {selStatus === 'for_sale' ? (
                    <div className="nx-com-kv"><span>{fa ? 'قیمت خرید:' : 'Price:'}</span><strong><bdi dir="ltr">${formatMoney(selectedUnit.price || 0, false)}</bdi></strong></div>
                  ) : (
                    <>
                      <div className="nx-com-kv"><span>{fa ? 'سطح / XP:' : 'Level / XP:'}</span><strong>{fa ? `سطح ${formatMoney(selectedUnit.business_level || 1, true)} (${formatMoney(selectedUnit.business_xp || 0, true)} XP)` : `Lv ${selectedUnit.business_level || 1}`}</strong></div>
                      <div className="nx-com-kv"><span>{fa ? 'درآمد روزانه:' : 'Daily Income:'}</span><strong><bdi dir="ltr">${formatMoney(selectedUnit.daily_income || 0, false)}</bdi></strong></div>
                      <div className="nx-com-kv"><span>{fa ? 'تعداد کارکنان:' : 'Staff:'}</span><strong>{formatMoney(selectedUnit.staff_count || 0, fa)}</strong></div>
                    </>
                  )}
                  {selectedUnit.for_sale_price && (
                    <div className="nx-com-kv"><span>{fa ? 'قیمت فروش مالک:' : 'Asking:'}</span><strong><bdi dir="ltr">${formatMoney(selectedUnit.for_sale_price, false)}</bdi></strong></div>
                  )}
                </div>

                <div className="nx-com-actions">
                  {selStatus === 'active' && selectedUnit.business_type === 'car_dealer' && onOpenDirectory && (
                    <button
                      type="button"
                      className="nx-com-btn is-blue"
                      onClick={onOpenDirectory}
                    >
                      {fa ? 'ورود به نمایشگاه خودرو' : 'Enter Car Dealership'}
                    </button>
                  )}
                  {selStatus === 'for_sale' && (
                    <button
                      type="button"
                      className="nx-com-btn is-blue"
                      disabled={selectedUnit.isPreviewShell || !userId}
                      onClick={() => openModal('buy')}
                    >
                      {fa ? 'خرید واحد (از حساب بانکی)' : 'Buy Unit (Bank)'}
                    </button>
                  )}

                  {isOwner && selStatus === 'owned_inactive' && (
                    <>
                      <button type="button" className="nx-com-btn is-green" disabled={selectedUnit.isPreviewShell} onClick={() => openModal('activate')}>
                        {fa ? 'راه‌اندازی کسب‌وکار' : 'Launch Business'}
                      </button>
                      <button type="button" className="nx-com-btn is-blue" disabled={selectedUnit.isPreviewShell} onClick={() => openModal('decor')}>
                        {fa ? 'تغییر دکوراسیون و تجهیزات' : 'Decor & Equipment'}
                      </button>
                      <button type="button" className="nx-com-btn is-amber" disabled={selectedUnit.isPreviewShell} onClick={() => openModal('ownership')}>
                        {fa ? 'فروش و انتقال مالکیت' : 'Sell & Transfer'}
                      </button>
                    </>
                  )}

                  {isOwner && selStatus === 'active' && (
                    <>
                      <button type="button" className="nx-com-btn is-green" onClick={() => { if (onOpenMyJob) onOpenMyJob(selectedUnit); }}>
                        {fa ? 'مدیریت کسب‌وکار' : 'Manage Business'}
                      </button>
                      <button type="button" className="nx-com-btn is-blue" disabled={selectedUnit.isPreviewShell} onClick={() => openModal('decor')}>
                        {fa ? 'تغییر دکوراسیون و تجهیزات' : 'Decor & Equipment'}
                      </button>
                      <button type="button" className="nx-com-btn is-amber" disabled={selectedUnit.isPreviewShell} onClick={() => openModal('ownership')}>
                        {fa ? 'فروش و انتقال مالکیت' : 'Sell & Transfer'}
                      </button>
                      <button type="button" className="nx-com-btn is-red" disabled={selectedUnit.isPreviewShell} onClick={() => openModal('pause')}>
                        {fa ? 'تعطیلی موقت کسب‌وکار' : 'Pause Business'}
                      </button>
                    </>
                  )}

                  {!isOwner && selStatus !== 'for_sale' && selectedUnit.for_sale_price > 0 && (
                    <button type="button" className="nx-com-btn is-amber" disabled={selectedUnit.isPreviewShell || !userId} onClick={() => openModal('resale_buy')}>
                      {fa ? `خرید از مالک ($${formatMoney(selectedUnit.for_sale_price, false)})` : 'Buy from Owner'}
                    </button>
                  )}

                  {!isOwner && selStatus !== 'for_sale' && !selectedUnit.for_sale_price && (
                    <button type="button" className="nx-com-btn is-ghost" disabled>
                      {fa ? 'مالک دارد' : 'Owned'}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* PORTAL SUB-MODALS */}
      {modal && selectedUnit && typeof document !== 'undefined' && createPortal(
        <div className="nx-com-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) setModal(null); }}>
          {modal === 'buy' && (
            <div className="nx-com-modal">
              <div className="nx-com-modal-head"><h3>{fa ? 'تأیید خرید واحد تجاری' : 'Buy Commercial Unit'}</h3></div>
              <div className="nx-com-kv-list">
                <div className="nx-com-kv"><span>{fa ? 'واحد:' : 'Unit:'}</span><strong>{selectedUnit.unit_number} ({floorLabelFa(Number(selectedUnit.floor_number))})</strong></div>
                <div className="nx-com-kv"><span>{fa ? 'قیمت واحد:' : 'Price:'}</span><strong><bdi dir="ltr">${formatMoney(selectedUnit.price || 0, false)}</bdi></strong></div>
                <div className="nx-com-kv"><span>{fa ? 'موجودی بانکی شما:' : 'Bank:'}</span><strong><bdi dir="ltr">${formatMoney(summary.bankBalance, false)}</bdi></strong></div>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: '#cbd5e1', lineHeight: 1.6 }}>
                {fa ? 'خرید این واحد فقط از حساب بانکی انجام می‌شود و به‌تنهایی شغل ایجاد نمی‌کند. پس از خرید می‌توانید کسب‌وکار دلخواه را راه‌اندازی کنید.' : 'Purchased strictly from bank balance; does not auto-create a job.'}
              </p>
              {modalErr && <div className="nx-com-banner is-err" style={{ margin: 0 }}>{modalErr}</div>}
              <div className="nx-com-tab-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" className="nx-com-btn is-blue" disabled={busy} onClick={handleBuyVacant}>{busy ? '…' : (fa ? 'تأیید خرید' : 'Confirm')}</button>
                <button type="button" className="nx-com-btn is-ghost" disabled={busy} onClick={() => setModal(null)}>{fa ? 'انصراف' : 'Cancel'}</button>
              </div>
            </div>
          )}

          {modal === 'resale_buy' && (
            <div className="nx-com-modal">
              <div className="nx-com-modal-head"><h3>{fa ? 'خرید واحد از مالک' : 'Buy Resale Unit'}</h3></div>
              <div className="nx-com-kv-list">
                <div className="nx-com-kv"><span>{fa ? 'فروشنده:' : 'Seller:'}</span><strong>{selectedUnit.owner_username}</strong></div>
                <div className="nx-com-kv"><span>{fa ? 'قیمت پیشنهادی:' : 'Asking:'}</span><strong><bdi dir="ltr">${formatMoney(selectedUnit.for_sale_price || 0, false)}</bdi></strong></div>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: '#fde68a', lineHeight: 1.6 }}>
                {fa ? 'پس از انتقال مالکیت، کسب‌وکار قبلی غیرفعال و دکوراسیون آن پاک می‌شود؛ XP و سطح مالک قبلی در سوابقش محفوظ می‌ماند.' : 'Previous business deactivates and decor resets.'}
              </p>
              {modalErr && <div className="nx-com-banner is-err" style={{ margin: 0 }}>{modalErr}</div>}
              <div className="nx-com-tab-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" className="nx-com-btn is-amber" disabled={busy} onClick={handleBuyResale}>{busy ? '…' : (fa ? 'تأیید خرید' : 'Buy')}</button>
                <button type="button" className="nx-com-btn is-ghost" disabled={busy} onClick={() => setModal(null)}>{fa ? 'انصراف' : 'Cancel'}</button>
              </div>
            </div>
          )}

          {modal === 'activate' && (
            <form className="nx-com-modal" onSubmit={handleActivate}>
              <div className="nx-com-modal-head"><h3>{fa ? 'راه‌اندازی کسب‌وکار در واحد' : 'Launch Business'}</h3></div>
              <div className="nx-com-type-grid">
                {COMMERCIAL_BUSINESS_TYPES.map((bt) => (
                  <button
                    key={bt.key}
                    type="button"
                    className={`nx-com-type-chip ${bizType === bt.key ? 'is-active' : ''}`}
                    onClick={() => setBizType(bt.key)}
                  >
                    <span style={{ fontSize: 16 }}>{bt.icon}</span>
                    <span>{bt.shortFa}</span>
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="nx-com-input"
                placeholder={fa ? 'نام کسب‌وکار (مثلاً: بوتیک نکسورا)' : 'Business name'}
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                required
              />
              <div className="nx-com-swatches">
                {DECOR_ACCENT_PRESETS.map((a) => (
                  <button key={a.key} type="button" className={`nx-com-swatch ${decorAccent === a.key ? 'is-active' : ''}`} onClick={() => setDecorAccent(a.key)}>
                    <i style={{ background: a.hex }} />{a.labelFa}
                  </button>
                ))}
              </div>
              {modalErr && <div className="nx-com-banner is-err" style={{ margin: 0 }}>{modalErr}</div>}
              <div className="nx-com-tab-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button type="submit" className="nx-com-btn is-green" disabled={busy}>{busy ? '…' : (fa ? 'راه‌اندازی و نصب دکور ۳D' : 'Launch')}</button>
                <button type="button" className="nx-com-btn is-ghost" disabled={busy} onClick={() => setModal(null)}>{fa ? 'انصراف' : 'Cancel'}</button>
              </div>
            </form>
          )}

          {modal === 'decor' && (
            <div className="nx-com-modal">
              <div className="nx-com-modal-head"><h3>{fa ? 'تغییر دکوراسیون و تجهیزات سه‌بعدی' : '3D Decor & Equipment'}</h3></div>
              <span style={{ fontSize: 11, color: '#bae6fd' }}>{fa ? 'رنگ نورپردازی نئونی (پیش‌نمایش زنده روی مدل ۳D):' : 'Accent color:'}</span>
              <div className="nx-com-swatches">
                {DECOR_ACCENT_PRESETS.map((a) => (
                  <button key={a.key} type="button" className={`nx-com-swatch ${decorAccent === a.key ? 'is-active' : ''}`} onClick={() => setDecorAccent(a.key)}>
                    <i style={{ background: a.hex }} />{a.labelFa}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: 11, color: '#bae6fd' }}>{fa ? 'سبک فضای داخلی:' : 'Interior style:'}</span>
              <div className="nx-com-swatches">
                {DECOR_STYLE_PRESETS.map((s) => (
                  <button key={s.key} type="button" className={`nx-com-swatch ${decorStyle === s.key ? 'is-active' : ''}`} onClick={() => setDecorStyle(s.key)}>
                    <i style={{ background: s.floorHex }} />{s.labelFa}
                  </button>
                ))}
              </div>
              {modalErr && <div className="nx-com-banner is-err" style={{ margin: 0 }}>{modalErr}</div>}
              <div className="nx-com-tab-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" className="nx-com-btn is-blue" disabled={busy} onClick={handleSaveDecor}>{busy ? '…' : (fa ? 'ذخیره در دیتابیس' : 'Save')}</button>
                <button type="button" className="nx-com-btn is-ghost" disabled={busy} onClick={() => setModal(null)}>{fa ? 'انصراف' : 'Cancel'}</button>
              </div>
            </div>
          )}

          {modal === 'pause' && (
            <div className="nx-com-modal">
              <div className="nx-com-modal-head"><h3>{fa ? 'تعطیلی موقت کسب‌وکار' : 'Pause Business'}</h3></div>
              <p style={{ margin: 0, fontSize: 11.5, color: '#e2e8f0', lineHeight: 1.65 }}>
                {fa ? 'با تعطیلی موقت، مالکیت واحد، سطح و XP شما کاملاً حفظ می‌شود؛ درآمدزایی متوقف شده و دکوراسیون سه‌بعدی واحد به حالت خریداری‌شده - غیرفعال بازمی‌گردد.' : 'Ownership and XP are preserved.'}
              </p>
              {modalErr && <div className="nx-com-banner is-err" style={{ margin: 0 }}>{modalErr}</div>}
              <div className="nx-com-tab-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" className="nx-com-btn is-red" disabled={busy} onClick={handlePauseBusiness}>{busy ? '…' : (fa ? 'تأیید تعطیلی موقت' : 'Confirm Pause')}</button>
                <button type="button" className="nx-com-btn is-ghost" disabled={busy} onClick={() => setModal(null)}>{fa ? 'انصراف' : 'Cancel'}</button>
              </div>
            </div>
          )}

          {modal === 'ownership' && (
            <div className="nx-com-modal">
              <div className="nx-com-modal-head"><h3>{fa ? 'فروش و انتقال مالکیت' : 'Sell & Transfer'}</h3></div>
              <div className="nx-com-tab-row">
                <button type="button" className={`nx-com-tab ${ownershipTab === 'list' ? 'is-active' : ''}`} onClick={() => setOwnershipTab('list')}>{fa ? 'آگهی فروش' : 'List'}</button>
                <button type="button" className={`nx-com-tab ${ownershipTab === 'transfer' ? 'is-active' : ''}`} onClick={() => setOwnershipTab('transfer')}>{fa ? 'انتقال سند' : 'Transfer'}</button>
                <button type="button" className={`nx-com-tab ${ownershipTab === 'history' ? 'is-active' : ''}`} onClick={() => setOwnershipTab('history')}>{fa ? 'سوابق' : 'History'}</button>
              </div>

              {ownershipTab === 'list' && (
                <>
                  <input type="number" min="1" className="nx-com-input" value={askingPrice} onChange={(e) => setAskingPrice(e.target.value)} placeholder={fa ? 'قیمت پیشنهادی فروش ($)' : 'Asking price'} />
                  <div className="nx-com-tab-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <button type="button" className="nx-com-btn is-amber" disabled={busy} onClick={() => handleListForSale(Number(askingPrice))}>{fa ? 'ثبت آگهی فروش' : 'List'}</button>
                    {selectedUnit.for_sale_price ? (
                      <button type="button" className="nx-com-btn is-red" disabled={busy} onClick={() => handleListForSale(null)}>{fa ? 'لغو آگهی' : 'Cancel Listing'}</button>
                    ) : (
                      <button type="button" className="nx-com-btn is-ghost" onClick={() => setModal(null)}>{fa ? 'بستن' : 'Close'}</button>
                    )}
                  </div>
                </>
              )}

              {ownershipTab === 'transfer' && (
                <form onSubmit={handleTransferDeed} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input type="text" className="nx-com-input" value={recipientInput} onChange={(e) => { setRecipientInput(e.target.value); setLookupResult(null); }} placeholder={fa ? 'شماره حساب ۶ رقمی یا username' : '6-digit ID or username'} />
                    <button type="button" className="nx-com-btn is-blue" style={{ width: 80, flexShrink: 0 }} disabled={busy} onClick={handleLookupRecipient}>{fa ? 'بررسی' : 'Check'}</button>
                  </div>
                  {lookupResult && (
                    <div className={`nx-com-banner ${lookupResult.ok ? 'is-ok' : 'is-err'}`} style={{ margin: 0 }}>
                      {lookupResult.ok ? `${lookupResult.data.full_name} (@${lookupResult.data.username})` : lookupResult.error}
                    </div>
                  )}
                  <div className="nx-com-tab-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <button type="submit" className="nx-com-btn is-amber" disabled={busy}>{fa ? 'تأیید انتقال سند' : 'Confirm'}</button>
                    <button type="button" className="nx-com-btn is-ghost" onClick={() => setModal(null)}>{fa ? 'انصراف' : 'Cancel'}</button>
                  </div>
                </form>
              )}

              {ownershipTab === 'history' && (
                <>
                  <div className="nx-com-history-list">
                    {historyRows.length === 0 ? (
                      <span style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>{fa ? 'هنوز سابقه‌ای ثبت نشده است.' : 'No history yet.'}</span>
                    ) : historyRows.map((h) => (
                      <div className="nx-com-history-item" key={h.id}>
                        <span>{HISTORY_LABELS[h.event_type] || h.event_type}</span>
                        <strong>{h.price ? <bdi dir="ltr">${formatMoney(h.price, false)}</bdi> : new Date(h.created_at).toLocaleDateString('fa-IR')}</strong>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="nx-com-btn is-ghost" onClick={() => setModal(null)}>{fa ? 'بستن' : 'Close'}</button>
                </>
              )}
              {modalErr && <div className="nx-com-banner is-err" style={{ margin: 0 }}>{modalErr}</div>}
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
