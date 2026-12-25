import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { formatMoney } from '../services/playerData.js';

function reqId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// Select the exact photorealistic cutaway diorama matching building type & unit ownership state
function pickCutawayAsset({ building, buildingType, unit, floorNumber, currentUserId }) {
  const bType = String(building?.building_type || buildingType || '').toLowerCase();
  const bName = String(building?.name || '').toLowerCase();
  const uUse = String(unit?.property_use || '').toLowerCase();

  // Adapt building interior visually by building type (non-residential buildings don't reuse homes!)
  if (
    uUse === 'shop' ||
    uUse === 'commercial' ||
    uUse === 'gun_shop' ||
    bType.includes('shop') ||
    bType.includes('commercial') ||
    bName.includes('فروشگاه') ||
    bName.includes('تجاری')
  ) {
    return '/cutaway/floor-commercial.jpg';
  }
  if (
    uUse === 'office' ||
    bType.includes('office') ||
    bType.includes('bank') ||
    bType.includes('townhall') ||
    bName.includes('اداری') ||
    bName.includes('دفتر')
  ) {
    return '/cutaway/floor-office.jpg';
  }

  const isOwned = Boolean(unit?.owner_id);
  const isMine = Boolean(isOwned && currentUserId && unit.owner_id === currentUserId);

  if (!isOwned) {
    return (Number(floorNumber) % 2 === 0)
      ? '/cutaway/floor-vacant-a.jpg'
      : '/cutaway/floor-vacant-b.jpg';
  }
  if (isMine) {
    return '/cutaway/floor-owned-self.jpg';
  }
  // Deterministic visual variety among the 3 owned interior states (seated, walking, furnished)
  const variants = [
    '/cutaway/floor-owned-sofa.jpg',
    '/cutaway/floor-owned-walk.jpg',
    '/cutaway/floor-owned-furnished.jpg',
  ];
  return variants[hashStr(unit?.id || `${building?.id}-${floorNumber}`) % variants.length];
}

function mapDeedError(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    NOT_UNIT_OWNER: 'شما مالک این واحد نیستید و مجاز به انتقال سند نیستید.',
    UNIT_ACTIVE_LISTING: 'این واحد هم‌اکنون در لیست فروش مشاور املاک است؛ ابتدا آگهی را لغو کنید.',
    RECIPIENT_NOT_FOUND: 'بازیکنی با این شماره حساب (شناسه بازیکن) یافت نشد.',
    CANNOT_TRANSFER_TO_SELF: 'نمی‌توانید سند را به حساب خودتان منتقل کنید.',
    UNIT_NOT_FOUND: 'واحد موردنظر در دیتابیس یافت نشد.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'عملیات انتقال سند در سرور در دسترس نیست؛ نسخه و دسترسی تابع دیتابیس باید بررسی شود.'
      : 'The deed-transfer server operation is unavailable. Verify the deployed database RPC version and permissions.';
  }
  return raw;
}

export default function BuildingUnitsPanel({
  building,
  units = [],
  busy = false,
  notice = '',
  currentUserId = null,
  walletBalance = 0,
  buildingType = 'home',
  fa = true,
  onClose,
  onBuyUnit,
  onSellViaRealtor,
  onRefreshBuilding,
}) {
  const [deedUnit, setDeedUnit] = useState(null);
  const [playerIdInput, setPlayerIdInput] = useState('');
  const [lookupState, setLookupState] = useState({ status: 'idle', player: null, error: '' });
  const [deedBusy, setDeedBusy] = useState(false);
  const [localNotice, setLocalNotice] = useState(null);
  const [realtorConfirmUnit, setRealtorConfirmUnit] = useState(null);

  useEffect(() => {
    setDeedUnit(null);
    setRealtorConfirmUnit(null);
    setPlayerIdInput('');
    setLookupState({ status: 'idle', player: null, error: '' });
    setLocalNotice(null);
  }, [building?.id]);

  // Debounced live server check using the project's real 6-digit account number (bank_account_number)
  useEffect(() => {
    if (!deedUnit) return undefined;
    const raw = playerIdInput.trim();
    if (!raw || raw.length < 2) {
      setLookupState({ status: 'idle', player: null, error: '' });
      return undefined;
    }
    if (!supabase) return undefined;
    let alive = true;
    setLookupState({ status: 'loading', player: null, error: '' });
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc('lookup_player_for_deed_v1', { p_identifier: raw });
      if (!alive) return;
      if (error) {
        setLookupState({ status: 'error', player: null, error: mapDeedError(error, fa) });
        return;
      }
      if (!data) {
        setLookupState({ status: 'error', player: null, error: fa ? 'بازیکن با این شناسه یافت نشد.' : 'Player not found.' });
        return;
      }
      if (data.is_self) {
        setLookupState({ status: 'error', player: null, error: fa ? 'این شناسه متعلق به خودتان است.' : 'Cannot transfer to yourself.' });
        return;
      }
      setLookupState({ status: 'valid', player: data, error: '' });
    }, 320);
    return () => { alive = false; clearTimeout(t); };
  }, [playerIdInput, deedUnit, fa]);

  if (!building) return null;

  // Strictly match real floor count from Supabase — NO fake floors
  const totalFloors = Math.max(1, Number(building.floors) || units.length || 1);
  // Fit all 6 floors cleanly inside one desktop 720p cinematic view; smooth scroll for taller towers
  const rowH = totalFloors <= 6 ? 76 : 72;

  const addressParts = [
    fa ? 'نکسورا سیتی' : 'Nexora City',
    building.city_streets?.label || building.neighborhood || (fa ? 'خیابان مرکزی' : 'Central Avenue'),
    `${fa ? 'پلاک' : '#'} ${String(building.building_number ?? (Number(building.visual_lot_index || 0) + 1)).padStart(2, '0')}`,
  ];
  const fullAddress = addressParts.filter(Boolean).join('، ');

  const floorNumbers = Array.from({ length: totalFloors }, (_, idx) => totalFloors - idx);

  async function handleConfirmTransfer() {
    if (!deedUnit || !playerIdInput.trim() || deedBusy || lookupState.status !== 'valid') return;
    setDeedBusy(true);
    setLocalNotice(null);
    const { data, error } = await supabase.rpc('transfer_residential_unit_deed_v1', {
      p_unit_id: deedUnit.id,
      p_recipient_identifier: playerIdInput.trim(),
      p_request_id: reqId(),
    });
    setDeedBusy(false);
    if (error) {
      setLocalNotice({ type: 'err', text: mapDeedError(error, fa) });
      return;
    }
    setLocalNotice({
      type: 'ok',
      text: fa
        ? `سند واحد ${deedUnit.unit_number} با موفقیت به «${data?.new_owner_username || playerIdInput.trim()}» منتقل شد.`
        : `Unit ${deedUnit.unit_number} transferred to ${data?.new_owner_username}.`,
    });
    setDeedUnit(null);
    setPlayerIdInput('');
    setLookupState({ status: 'idle', player: null, error: '' });
    if (onRefreshBuilding) await onRefreshBuilding();
  }

  const displayNotice = localNotice
    ? localNotice
    : notice
      ? { type: notice.includes('موفق') || notice.toLowerCase().includes('success') ? 'ok' : 'err', text: notice }
      : null;

  return (
    <div
      className="nx-units-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={building.name}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Floating top-right Player Balance badge (exact Reference 1 position) */}
      <div className="nx-units-balance-pill" dir={fa ? 'rtl' : 'ltr'}>
        <i aria-hidden="true">🪙</i>
        <span>{fa ? 'موجودی بازیکن:' : 'Balance:'}</span>
        <strong><bdi dir="ltr">${formatMoney(walletBalance, false)}</bdi></strong>
      </div>

      <section className="nx-units-panel">
        <header className="nx-units-header">
          <span className="nx-units-head-left" dir={fa ? 'rtl' : 'ltr'}>
            {fa ? `${formatMoney(totalFloors, true)} طبقه` : `${totalFloors} Floors`}
          </span>

          <div className="nx-units-title-wrap">
            <h2>{building.name}</h2>
            <p>{fullAddress}</p>
          </div>

          <button type="button" className="nx-units-back-btn" onClick={onClose}>
            <span aria-hidden="true">←</span>
            <span>{fa ? 'بازگشت به نقشه' : 'Back to Map'}</span>
          </button>
        </header>

        {displayNotice && (
          <div className={`nx-units-notice ${displayNotice.type === 'ok' ? 'is-ok' : 'is-err'}`} role="status">
            {displayNotice.text}
          </div>
        )}

        <div className="nx-units-workspace">
          <div className="nx-units-scroll">
            <div className="nx-units-stage-caption">
              <span />
              <span>{fa ? 'نمای سه‌بعدی نیمه‌باز' : '3D Cutaway View'}</span>
              <span />
            </div>

            {/* Architectural Roof Parapet + Elevator Penthouse Cap */}
            <div className="nx-cutaway-roof-row">
              <span />
              <div className="nx-cutaway-roof" />
              <span />
            </div>

            <div className="nx-cutaway-stack">
              {floorNumbers.map((f) => {
                const unit = units.find((item) => Number(item.floor_number) === f);
                const isOwned = Boolean(unit?.owner_id);
                const isMine = Boolean(isOwned && currentUserId && unit.owner_id === currentUserId);
                const priceNum = Number(unit?.price || 0);
                const sale90 = Math.round(priceNum * 0.9);
                const assetUrl = pickCutawayAsset({
                  building,
                  buildingType,
                  unit,
                  floorNumber: f,
                  currentUserId,
                });

                return (
                  <div
                    key={unit?.id || `floor-${f}`}
                    className={`nx-floor-row ${isMine ? 'is-mine' : ''}`}
                    style={{ height: `${rowH}px` }}
                  >
                    {/* 1. Floor Label Bracket (far LEFT matching Reference 1) */}
                    <div className="nx-floor-label">
                      <span>{fa ? `طبقه ${formatMoney(f, true)}` : `F${f}`}</span>
                      {f === 1 && <small>{fa ? '(همکف)' : '(Ground)'}</small>}
                    </div>

                    {/* 2. Photorealistic Architectural Cutaway Diorama */}
                    <div className="nx-floor-diorama">
                      <img src={assetUrl} alt={fa ? `طبقه ${f}` : `Floor ${f}`} loading="eager" />
                    </div>

                    {/* 3. Attached Frosted Glass Action Card (directly RIGHT of building) */}
                    <article className={`nx-floor-card ${isMine ? 'is-mine' : isOwned ? 'is-owned' : 'is-vacant'}`}>
                      {!unit ? (
                        <span className="nx-unit-sub-meta">
                          {busy ? (fa ? 'در حال بارگذاری…' : 'Loading…') : (fa ? 'واحد ثبت‌نشده' : 'Unregistered')}
                        </span>
                      ) : isMine ? (
                        <>
                          <span className="nx-unit-mine-tag">
                            ★ {fa ? `واحد شما (${unit.unit_number})` : `Your Unit (${unit.unit_number})`}
                          </span>
                          <div className="nx-unit-owner-btns">
                            <button
                              type="button"
                              className="nx-unit-owner-btn is-realtor"
                              disabled={busy}
                              onClick={() => { setDeedUnit(null); setRealtorConfirmUnit(unit); }}
                            >
                              {fa ? 'فروش توسط مشاور املاک | ' : 'Sell via Realtor | '}
                              <bdi dir="ltr">${formatMoney(sale90, false)}</bdi>
                            </button>
                            <button
                              type="button"
                              className="nx-unit-owner-btn"
                              disabled={busy}
                              onClick={() => {
                                setRealtorConfirmUnit(null);
                                setPlayerIdInput('');
                                setLookupState({ status: 'idle', player: null, error: '' });
                                setDeedUnit(unit);
                              }}
                            >
                              {fa ? 'انتقال سند به شخص' : 'Transfer Deed'}
                            </button>
                          </div>
                        </>
                      ) : isOwned ? (
                        <>
                          <button type="button" className="nx-unit-owned-btn" disabled>
                            {fa ? 'مالک دارد' : 'OWNED'}
                          </button>
                          <span className="nx-unit-sub-meta">
                            {fa ? `مالک: ${unit.owner_username || 'بازیکن'}` : `Owner: ${unit.owner_username || 'Player'}`}
                          </span>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="nx-unit-buy-btn"
                            disabled={busy || !currentUserId}
                            onClick={() => onBuyUnit(unit)}
                          >
                            {fa ? 'خرید' : 'BUY'}
                          </button>
                          <span className="nx-unit-sub-meta">
                            {fa ? 'قیمت: ' : 'Price: '}
                            <bdi dir="ltr">${formatMoney(priceNum, false)}</bdi>
                          </span>
                        </>
                      )}
                    </article>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Floating Dark Glass Deed Transfer Popup (exact Reference 1 right panel!) */}
          {deedUnit && (
            <div className="nx-deed-popup-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) setDeedUnit(null); }}>
              <div className="nx-deed-card">
                <h3>{fa ? 'انتقال سند به شخص' : 'Transfer Deed'}</h3>
                <p className="nx-deed-subtitle">
                  {fa ? `واحد ${deedUnit.unit_number} - ${building.name}` : `Unit ${deedUnit.unit_number} - ${building.name}`}
                </p>

                <label className="nx-deed-field">
                  <span>{fa ? 'شناسه بازیکن (شماره حساب ۶ رقمی):' : 'Player ID (6-digit account):'}</span>
                  <input
                    type="text"
                    value={playerIdInput}
                    onChange={(e) => setPlayerIdInput(e.target.value)}
                    placeholder={fa ? 'مثال: 482910 یا نام کاربری' : 'e.g. 482910 or username'}
                    autoFocus
                  />
                </label>

                {lookupState.status === 'loading' && (
                  <span className="nx-unit-sub-meta">{fa ? 'در حال بررسی شناسه…' : 'Validating…'}</span>
                )}
                {lookupState.status === 'valid' && lookupState.player && (
                  <span className="nx-deed-valid">
                    ✓ {fa ? `شناسه معتبر (${lookupState.player.full_name || lookupState.player.username})` : `Valid (${lookupState.player.username})`}
                  </span>
                )}
                {lookupState.status === 'error' && (
                  <span className="nx-deed-invalid">✕ {lookupState.error}</span>
                )}

                <div className="nx-deed-actions">
                  <button
                    type="button"
                    className="nx-deed-confirm"
                    disabled={deedBusy || lookupState.status !== 'valid'}
                    onClick={handleConfirmTransfer}
                  >
                    {deedBusy ? '…' : (fa ? 'تأیید انتقال' : 'Confirm')}
                  </button>
                  <button
                    type="button"
                    className="nx-deed-cancel"
                    disabled={deedBusy}
                    onClick={() => setDeedUnit(null)}
                  >
                    {fa ? 'انصراف' : 'Cancel'}
                  </button>
                </div>

                <p className="nx-deed-summary">
                  {fa ? (
                    <>
                      مالکیت فعلی: شما | ارزش فعلی: <bdi dir="ltr">${formatMoney(deedUnit.price || 0, false)}</bdi> | کارمزد انتقال: <bdi dir="ltr">$0</bdi>
                      <br />
                      تراکنش امن
                    </>
                  ) : (
                    `Owner: You | Value: $${Number(deedUnit.price || 0).toLocaleString('en-US')} | Fee: $0`
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Floating Confirm Realtor Sale Popup */}
          {realtorConfirmUnit && (
            <div className="nx-deed-popup-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) setRealtorConfirmUnit(null); }}>
              <div className="nx-deed-card">
                <h3>{fa ? 'فروش توسط مشاور املاک' : 'Sell via Realtor'}</h3>
                <p className="nx-deed-subtitle">
                  {fa ? `واحد ${realtorConfirmUnit.unit_number} - ${building.name}` : `Unit ${realtorConfirmUnit.unit_number}`}
                </p>
                <p className="nx-deed-summary" style={{ color: '#e0f2fe', fontSize: 11 }}>
                  {fa ? (
                    <>
                      ارزش فعلی واحد: <bdi dir="ltr">${formatMoney(realtorConfirmUnit.price || 0, false)}</bdi>
                      <br />
                      قیمت فروش (۹۰٪): <bdi dir="ltr">${formatMoney(Math.round(Number(realtorConfirmUnit.price || 0) * 0.9), false)}</bdi>
                      <br />
                      کمیسیون مشاور (۱۰٪): <bdi dir="ltr">${formatMoney(Math.round(Number(realtorConfirmUnit.price || 0) * 0.1), false)}</bdi>
                      <br />
                      تا تکمیل معامله، مالکیت واحد نزد شما باقی می‌ماند.
                    </>
                  ) : (
                    `Sale price (90%): $${Math.round(Number(realtorConfirmUnit.price || 0) * 0.9).toLocaleString('en-US')}`
                  )}
                </p>
                <div className="nx-deed-actions">
                  <button
                    type="button"
                    className="nx-deed-confirm"
                    onClick={() => {
                      const u = realtorConfirmUnit;
                      setRealtorConfirmUnit(null);
                      if (onSellViaRealtor) {
                        onSellViaRealtor({
                          ...u,
                          buildingName: building.name,
                          name: `${building.name} · واحد ${u.unit_number}`,
                          nameEn: `${building.name} · Unit ${u.unit_number}`,
                        });
                      }
                    }}
                  >
                    {fa ? 'انتخاب مشاور و ثبت' : 'Choose Realtor'}
                  </button>
                  <button
                    type="button"
                    className="nx-deed-cancel"
                    onClick={() => setRealtorConfirmUnit(null)}
                  >
                    {fa ? 'انصراف' : 'Cancel'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
