import { useEffect, useState } from 'react';
import ResidentialCutaway from '../ResidentialCutaway.jsx';
import { supabase } from '../supabaseClient';
import { formatMoney } from '../services/playerData.js';

function reqId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function mapDeedError(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    NOT_UNIT_OWNER: 'شما مالک این واحد نیستید و مجاز به انتقال سند نیستید.',
    UNIT_ACTIVE_LISTING: 'این واحد هم‌اکنون در لیست فروش مشاور املاک است؛ ابتدا آگهی را لغو کنید.',
    RECIPIENT_NOT_FOUND: 'بازیکنی با این شناسه (Player ID) یافت نشد.',
    CANNOT_TRANSFER_TO_SELF: 'نمی‌توانید سند را به حساب خودتان منتقل کنید.',
    UNIT_NOT_FOUND: 'واحد موردنظر در دیتابیس یافت نشد.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'فایل مایگریشن 20261224131500_deed_transfer_and_lookup_v1.sql هنوز روی Supabase اجرا نشده است.'
      : 'Run migration 20261224131500_deed_transfer_and_lookup_v1.sql on Supabase first.';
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
  const [localNotice, setLocalNotice] = useState(null); // { type: 'ok'|'err', text }
  const [realtorConfirmUnit, setRealtorConfirmUnit] = useState(null);

  useEffect(() => {
    setDeedUnit(null);
    setRealtorConfirmUnit(null);
    setPlayerIdInput('');
    setLookupState({ status: 'idle', player: null, error: '' });
    setLocalNotice(null);
  }, [building?.id]);

  // Debounced live server validation of target Player ID (6-digit account, username, or UUID)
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

  const totalFloors = Math.max(1, Number(building.floors) || units.length || 1);
  // Roof area matches ResidentialCutaway.jsx proportion (roofH=0.38, floorH=1.68)
  const rowH = totalFloors <= 6 ? 72 : 68;
  const roofPx = Math.round(rowH * (0.38 / 1.68));
  const cutawayTotalPx = roofPx + totalFloors * rowH;

  const addressParts = [
    fa ? 'نکسورا سیتی' : 'Nexora City',
    building.city_streets?.label || building.neighborhood || (fa ? 'خیابان مرکزی' : 'Central Avenue'),
    `${fa ? 'پلاک' : '#'} ${String(building.building_number ?? (Number(building.visual_lot_index || 0) + 1)).padStart(2, '0')}`,
  ];
  const fullAddress = addressParts.filter(Boolean).join('، ');

  const floorNumbers = Array.from({ length: totalFloors }, (_, idx) => totalFloors - idx);

  async function handleConfirmTransfer() {
    if (!deedUnit || !playerIdInput.trim() || deedBusy) return;
    if (lookupState.status !== 'valid') return;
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
      {/* Floating player balance badge (outside panel, matches reference) */}
      <div className="nx-units-balance-pill" dir={fa ? 'rtl' : 'ltr'}>
        <i aria-hidden="true">🪙</i>
        <span>{fa ? 'موجودی بازیکن:' : 'Balance:'}</span>
        <strong><bdi dir="ltr">${formatMoney(walletBalance, false)}</bdi></strong>
      </div>

      <section className="nx-units-panel" dir={fa ? 'rtl' : 'ltr'}>
        <header className="nx-units-header">
          <button type="button" className="nx-units-back-btn" onClick={onClose}>
            <span aria-hidden="true">←</span>
            <span>{fa ? 'بازگشت به مپ' : 'Back to Map'}</span>
          </button>
          <div className="nx-units-title-wrap">
            <h2>{building.name}</h2>
            <p>{fullAddress}</p>
          </div>
          <div className="nx-units-head-spacer">
            {fa ? `${formatMoney(totalFloors, true)} طبقه` : `${totalFloors} Floors`}
          </div>
        </header>

        {displayNotice && (
          <div className={`nx-units-notice ${displayNotice.type === 'ok' ? 'is-ok' : 'is-err'}`} role="status">
            {displayNotice.text}
          </div>
        )}

        <div className="nx-units-workspace">
          <div className="nx-units-scroll">
            <div className="nx-units-grid-caption">
              <span />
              <span>{fa ? 'نمای سه‌بعدی نیمه‌باز' : '3D Cutaway View'}</span>
              <span>{fa ? 'وضعیت و عملیات واحدها' : 'Unit Actions'}</span>
            </div>

            <div className="nx-units-stage">
              {/* Column 1: Floor Labels */}
              <div className="nx-units-floor-labels" style={{ paddingTop: `${roofPx}px` }}>
                {floorNumbers.map((f) => {
                  const u = units.find((item) => Number(item.floor_number) === f);
                  const isMine = Boolean(u?.owner_id && currentUserId && u.owner_id === currentUserId);
                  return (
                    <div
                      key={f}
                      className={`nx-units-floor-label ${isMine ? 'is-mine' : ''}`}
                      style={{ height: `${rowH}px` }}
                    >
                      <span>{fa ? `طبقه ${formatMoney(f, true)}` : `F${f}`}</span>
                      {f === 1 && <small>{fa ? '(همکف)' : '(Ground)'}</small>}
                    </div>
                  );
                })}
              </div>

              {/* Column 2: True Three.js 3D Cutaway */}
              <div className="nx-units-cutaway-box" style={{ height: `${cutawayTotalPx}px` }}>
                <ResidentialCutaway
                  floors={totalFloors}
                  units={units}
                  currentUserId={currentUserId}
                  buildingType={buildingType}
                  buildingSeed={Number(building.visual_lot_index || building.building_number || 0)}
                  selectedFloor={deedUnit?.floor_number ?? null}
                />
              </div>

              {/* Column 3: Synchronized Unit Action Cards */}
              <div className="nx-units-actions-col" style={{ paddingTop: `${roofPx}px` }}>
                {floorNumbers.map((f) => {
                  const unit = units.find((item) => Number(item.floor_number) === f);
                  if (!unit) {
                    return (
                      <div key={f} className="nx-units-action-slot" style={{ height: `${rowH}px` }}>
                        <article className="nx-unit-card">
                          <span className="nx-unit-sub-meta">
                            {busy ? (fa ? 'در حال بارگذاری…' : 'Loading…') : (fa ? 'ثبت‌نشده' : 'Unregistered')}
                          </span>
                        </article>
                      </div>
                    );
                  }
                  const isOwned = Boolean(unit.owner_id);
                  const isMine = Boolean(isOwned && currentUserId && unit.owner_id === currentUserId);
                  const priceNum = Number(unit.price || 0);
                  const sale90 = Math.round(priceNum * 0.9);

                  return (
                    <div key={unit.id} className="nx-units-action-slot" style={{ height: `${rowH}px` }}>
                      <article className={`nx-unit-card ${isMine ? 'is-mine' : isOwned ? 'is-owned' : 'is-vacant'}`}>
                        {isMine ? (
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
                                onClick={() => { setRealtorConfirmUnit(null); setPlayerIdInput(''); setLookupState({ status: 'idle', player: null, error: '' }); setDeedUnit(unit); }}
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
          </div>

          {/* Side Glass Popup: Deed Transfer (matches attached reference image!) */}
          {deedUnit && (
            <div className="nx-deed-popup-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) setDeedUnit(null); }}>
              <div className="nx-deed-card">
                <h3>{fa ? 'انتقال سند به شخص' : 'Transfer Deed'}</h3>
                <p className="nx-deed-subtitle">
                  {fa ? `واحد ${deedUnit.unit_number} - ${building.name}` : `Unit ${deedUnit.unit_number} - ${building.name}`}
                </p>

                <label className="nx-deed-field">
                  <span>{fa ? 'شناسه بازیکن (Player ID):' : 'Player ID:'}</span>
                  <input
                    type="text"
                    value={playerIdInput}
                    onChange={(e) => setPlayerIdInput(e.target.value)}
                    placeholder={fa ? 'شماره ۶ رقمی یا نام کاربری' : '6-digit ID or username'}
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

          {/* Confirm Realtor Sale Popup */}
          {realtorConfirmUnit && (
            <div className="nx-deed-popup-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) setRealtorConfirmUnit(null); }}>
              <div className="nx-deed-card">
                <h3>{fa ? 'فروش توسط مشاور املاک' : 'Sell via Realtor'}</h3>
                <p className="nx-deed-subtitle">
                  {fa ? `واحد ${realtorConfirmUnit.unit_number} - ${building.name}` : `Unit ${realtorConfirmUnit.unit_number}`}
                </p>
                <p className="nx-deed-summary" style={{ color: '#e0f2fe', fontSize: 11 }}>
                  {fa
                    ? `ارزش فعلی واحد: $${formatMoney(realtorConfirmUnit.price || 0, false)}\nقیمت فروش (۹۰٪): $${formatMoney(Math.round(Number(realtorConfirmUnit.price || 0) * 0.9), false)}\nکمیسیون مشاور (۱۰٪): $${formatMoney(Math.round(Number(realtorConfirmUnit.price || 0) * 0.1), false)}\nتا زمان تکمیل معامله، مالکیت واحد نزد شما باقی می‌ماند.`
                    : `Sale price (90%): $${Math.round(Number(realtorConfirmUnit.price || 0) * 0.9).toLocaleString('en-US')}`}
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
