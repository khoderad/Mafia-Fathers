import { useEffect, useState } from 'react';
import {
  BANK_INVEST_PLANS,
  DEGREE_PROGRAMS,
  DRIVING_LICENSE_TIERS,
  SHOP_JEWELRY_LIST,
  SHOP_MOBILE_LIST,
  bankClaimInvestment,
  bankDeposit,
  bankInvest,
  bankTransferByAccount,
  bankWithdraw,
  buyShopJewelry,
  buyShopMobile,
  claimDegreeEnrollment,
  claimDrivingLicense,
  loadBankState,
  loadMunicipalityState,
  loadPoliceState,
  loadShopDirectory,
  loadTaxiDirectory,
  lookupAccountOwner,
  renewPlayerLicense,
  startDegreeEnrollment,
  startDrivingLicense,
} from '../services/buildingPanelsData.js';
import { buyCarDealerShowcaseCar, loadBusinessPurchaseCatalog, loadCarDealerShowcase, purchaseBusinessProduct, updateCarDealerShowcasePrice } from '../services/productCatalogData.js';
import { buyRealtorListing, formatStarString, loadRealtorDirectory, loadRealtorMarketplace } from '../services/realtorData.js';
import { formatRemainingCountdown, isNexoraNightNow, clearCriminalRecordWithNC } from '../services/ownedJobsData.js';
import { formatMoney } from '../services/playerData.js';

function BankView({ userId, fa, onRefreshParent, onOpenMobileBank }) {
  const [state, setState] = useState({ cash: 0, bank: 0, accountNumber: '', investments: [] });
  const [depositAmt, setDepositAmt] = useState('');
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [investAmt, setInvestAmt] = useState('');
  const [investDays, setInvestDays] = useState(7);
  const [acctNum, setAcctNum] = useState('');
  const [acctOwner, setAcctOwner] = useState(null);
  const [transferAmt, setTransferAmt] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [, setTick] = useState(0);
  const isNight = isNexoraNightNow();

  async function refresh() {
    if (!userId) return;
    const s = await loadBankState(userId);
    setState(s);
  }
  useEffect(() => { refresh(); }, [userId]);
  useEffect(() => { const id = setInterval(() => setTick((t) => t + 1), 1000); return () => clearInterval(id); }, []);

  async function run(fn, okMsg) {
    setBusy(true); setNotice(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: okMsg(res.data) });
    await refresh();
    if (onRefreshParent) onRefreshParent();
  }

  async function handleLookup() {
    if (!acctNum.trim()) return;
    setBusy(true); setNotice(null); setAcctOwner(null);
    const res = await lookupAccountOwner(acctNum.trim());
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setAcctOwner(res.data);
  }

  return (
    <div className="nx-bldg-body">
      {isNight && (
        <div className="nx-night-closed-banner">
          <span>🌙 {fa ? 'شعب بانک در ساعات شب تعطیل هستند؛ برای انتقال پول از همراه بانک استفاده کنید.' : 'Bank closed at night.'}</span>
          <button type="button" onClick={onOpenMobileBank}>📱 {fa ? 'همراه بانک' : 'Mobile Bank'}</button>
        </div>
      )}

      <div className="nx-bldg-kpis">
        <div className="nx-bldg-kpi"><small>{fa ? 'نقد کیف پول' : 'Wallet Cash'}</small><b>${formatMoney(state.cash, fa)}</b></div>
        <div className="nx-bldg-kpi"><small>{fa ? 'موجودی حساب بانکی' : 'Bank Balance'}</small><b>${formatMoney(state.bank, fa)}</b></div>
        <div className="nx-bldg-kpi"><small>{fa ? 'شماره حساب شما' : 'Account #'}</small><b>{state.accountNumber || '—'}</b></div>
      </div>

      {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

      <div className="nx-bldg-grid">
        <div className="nx-bldg-card">
          <h4>💰 {fa ? 'واریز به حساب بانکی' : 'Deposit'}</h4>
          <input type="number" min="1" placeholder={fa ? 'مبلغ واریز (نقد به بانکی)' : 'Amount'} value={depositAmt} onChange={(e) => setDepositAmt(e.target.value)} />
          <button type="button" className="nx-bldg-btn" disabled={busy || Number(depositAmt) <= 0}
            onClick={() => run(() => bankDeposit(depositAmt), () => (fa ? 'مبلغ با موفقیت به حساب بانکی واریز شد.' : 'Deposited!')).then(() => setDepositAmt(''))}>
            {fa ? 'واریز' : 'Deposit'}
          </button>
        </div>
        <div className="nx-bldg-card">
          <h4>💵 {fa ? 'برداشت از حساب بانکی' : 'Withdraw'}</h4>
          <input type="number" min="1" placeholder={fa ? 'مبلغ برداشت (بانکی به نقد)' : 'Amount'} value={withdrawAmt} onChange={(e) => setWithdrawAmt(e.target.value)} />
          <button type="button" className="nx-bldg-btn is-secondary" disabled={busy || Number(withdrawAmt) <= 0}
            onClick={() => run(() => bankWithdraw(withdrawAmt), () => (fa ? 'مبلغ با موفقیت به کیف پول نقد منتقل شد.' : 'Withdrawn!')).then(() => setWithdrawAmt(''))}>
            {fa ? 'برداشت' : 'Withdraw'}
          </button>
        </div>
      </div>

      <div className="nx-bldg-card">
        <h4>📈 {fa ? 'سرمایه‌گذاری بانکی' : 'Investment'}</h4>
        <input type="number" min="1" placeholder={fa ? 'مقدار سرمایه‌گذاری (از حساب بانکی)' : 'Principal'} value={investAmt} onChange={(e) => setInvestAmt(e.target.value)} />
        <div className="nx-plan-checks">
          {BANK_INVEST_PLANS.map((p) => (
            <label key={p.days} className={`nx-plan-check ${investDays === p.days ? 'is-active' : ''}`}>
              <input type="checkbox" checked={investDays === p.days} onChange={() => setInvestDays(p.days)} />
              <span>{fa ? p.labelFa : p.labelEn}</span>
            </label>
          ))}
        </div>
        <button type="button" className="nx-bldg-btn" disabled={busy || Number(investAmt) <= 0}
          onClick={() => run(() => bankInvest(investAmt, investDays), (d) => (fa ? `سرمایه‌گذاری ثبت شد! سود پیش‌بینی‌شده: $${formatMoney(d?.profit_amount || 0, true)}` : 'Invested!')).then(() => setInvestAmt(''))}>
          {fa ? 'تأیید سرمایه‌گذاری' : 'Confirm Investment'}
        </button>

        {state.investments.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 4 }}>
            {state.investments.map((inv) => {
              const cd = formatRemainingCountdown(inv.matures_at);
              const ready = !cd;
              return (
                <div className="nx-list-row" key={inv.id}>
                  <span><b>${formatMoney(inv.principal_amount, fa)}</b> + <small>${formatMoney(inv.profit_amount, fa)} ({inv.rate_percent}٪)</small></span>
                  <button type="button" className="nx-bldg-btn" disabled={!ready || busy}
                    onClick={() => run(() => bankClaimInvestment(inv.id), (d) => (fa ? `مبلغ $${formatMoney(d?.payout || 0, true)} (اصل + سود) واریز شد.` : 'Claimed!'))}>
                    {ready ? (fa ? 'دریافت سود و اصل' : 'Claim') : `⏳ ${cd}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="nx-bldg-card">
        <h4>🔁 {fa ? 'انتقال پول با شماره حساب' : 'Transfer by Account #'}</h4>
        <div className="nx-bldg-row">
          <input style={{ flex: 1, minWidth: 130 }} type="text" maxLength={6} placeholder={fa ? 'شماره حساب ۶ رقمی' : '6-digit account'} value={acctNum} onChange={(e) => { setAcctNum(e.target.value); setAcctOwner(null); }} />
          <button type="button" className="nx-bldg-btn is-secondary" disabled={busy || acctNum.trim().length < 6} onClick={handleLookup}>
            {fa ? 'استعلام' : 'Lookup'}
          </button>
          {acctOwner && <span className="nx-acct-owner-pill">✓ {acctOwner.full_name || acctOwner.username}</span>}
        </div>
        {acctOwner && (
          <div className="nx-bldg-row">
            <input style={{ flex: 1 }} type="number" min="1" placeholder={fa ? 'مبلغ انتقال (دلار)' : 'Amount'} value={transferAmt} onChange={(e) => setTransferAmt(e.target.value)} />
            <button type="button" className="nx-bldg-btn" disabled={busy || Number(transferAmt) <= 0}
              onClick={() => run(() => bankTransferByAccount(acctNum.trim(), transferAmt), (d) => (fa ? `انتقال انجام شد (کارمزد: $${formatMoney(d?.fee || 0, true)}).` : 'Transferred!')).then(() => setTransferAmt(''))}>
              {fa ? 'انتقال' : 'Transfer'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function MunicipalityView({ userId, fa, onRefreshParent }) {
  const [state, setState] = useState({ degrees: [], enrollments: [], licenses: [] });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [, setTick] = useState(0);

  async function refresh() { if (userId) setState(await loadMunicipalityState(userId)); }
  useEffect(() => { refresh(); }, [userId]);
  useEffect(() => { const id = setInterval(() => setTick((t) => t + 1), 1000); return () => clearInterval(id); }, []);

  async function act(fn, okText) {
    setBusy(true); setNotice(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: okText });
    await refresh();
    if (onRefreshParent) onRefreshParent();
  }

  return (
    <div className="nx-bldg-body">
      {isNexoraNightNow() && (
        <div className="nx-night-closed-banner"><span>🌙 {fa ? 'شهرداری در ساعات شب تعطیل است.' : 'Municipality closed at night.'}</span></div>
      )}
      {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

      <div className="nx-bldg-card">
        <h4>📜 {fa ? 'وضعیت مجوزهای فعال بازیکن' : 'Active Licenses'}</h4>
        {state.licenses.length === 0 ? (
          <small style={{ color: '#94a3b8' }}>{fa ? 'هنوز مجوز کسب‌وکاری ثبت نشده است.' : 'No business licenses yet.'}</small>
        ) : state.licenses.map((lic) => (
          <div className="nx-list-row" key={`${lic.type}-${lic.id}`}>
            <span><b>{lic.name}</b> · <small>{lic.status === 'active' ? (fa ? 'فعال ✓' : 'Active') : (fa ? 'باطل‌شده' : 'Revoked')}</small></span>
            {lic.status !== 'active' && (
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => renewPlayerLicense(lic.type, lic.id), fa ? 'مجوز تمدید شد (۱٬۰۰۰ دلار کسر شد).' : 'Renewed!')}>
                {fa ? 'بازبینی و تمدید (۱٬۰۰۰ دلار)' : 'Renew ($1,000)'}
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="nx-bldg-card">
        <h4>🎓 {fa ? 'دریافت مدرک تحصیلی (پس از دریافت در رزومه نمایش داده می‌شود)' : 'University Degrees'}</h4>
        {DEGREE_PROGRAMS.map((deg) => {
          const owned = state.degrees.includes(deg.code);
          const enr = state.enrollments.find((e) => e.degree_code === deg.code);
          const cd = enr ? formatRemainingCountdown(enr.completes_at) : '';
          const ready = enr && !cd;
          return (
            <div className="nx-list-row" key={deg.code}>
              <div>
                <b>{deg.icon} {deg.titleFa}</b>
                <div><small>{fa ? `هزینه: $${formatMoney(deg.fee, true)} · زمان: ${formatMoney(deg.hours, true)} ساعت` : `$${deg.fee} · ${deg.hours}h`}</small></div>
              </div>
              {owned ? (
                <span className="nx-acct-owner-pill">{fa ? 'دریافت‌شده ✓' : 'Owned ✓'}</span>
              ) : ready ? (
                <button type="button" className="nx-bldg-btn" disabled={busy}
                  onClick={() => act(() => claimDegreeEnrollment(enr.id), fa ? `مدرک ${deg.titleFa} صادر و به رزومه اضافه شد.` : 'Degree issued!')}>
                  {fa ? 'دریافت مدرک' : 'Claim'}
                </button>
              ) : enr ? (
                <span className="nx-owned-badge">⏳ {cd}</span>
              ) : (
                <button type="button" className="nx-bldg-btn" disabled={busy}
                  onClick={() => act(() => startDegreeEnrollment(deg.code), fa ? `ثبت‌نام مدرک ${deg.titleFa} انجام شد.` : 'Enrolled!')}>
                  {fa ? `دریافت ($${formatMoney(deg.fee, true)})` : `Enroll ($${deg.fee})`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PoliceView({ userId, fa, onRefreshParent }) {
  const [state, setState] = useState({ certificates: [], enrollments: [], career: null });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [, setTick] = useState(0);

  async function refresh() { if (userId) setState(await loadPoliceState(userId)); }
  useEffect(() => { refresh(); }, [userId]);
  useEffect(() => { const id = setInterval(() => setTick((t) => t + 1), 1000); return () => clearInterval(id); }, []);

  async function act(fn, okText) {
    setBusy(true); setNotice(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: okText });
    await refresh();
    if (onRefreshParent) onRefreshParent();
  }

  const arrestEndIso = state.career?.criminal_record && state.career?.last_arrested_at
    ? new Date(new Date(state.career.last_arrested_at).getTime() + 30 * 86400000).toISOString()
    : null;
  const daysLeft = arrestEndIso ? Math.max(0, Math.ceil((new Date(arrestEndIso).getTime() - Date.now()) / 86400000)) : 0;

  return (
    <div className="nx-bldg-body">
      {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

      <div className="nx-bldg-card">
        <h4>🛡️ {fa ? 'وضعیت سوءپیشینه' : 'Criminal Record'}</h4>
        {state.career?.criminal_record ? (
          <div className="nx-list-row">
            <span>{fa ? `سوءپیشینه فعال · زمان باقی‌مانده تا رفع: ${formatMoney(daysLeft || 30, true)} روز` : `Active record · ${daysLeft || 30}d left`}</span>
            <button type="button" className="nx-bldg-btn" disabled={busy}
              onClick={() => act(() => clearCriminalRecordWithNC(), fa ? 'سوءپیشینه با NC Coin پاک شد.' : 'Cleared!')}>
              {fa ? `رفع با ${formatMoney(daysLeft || 30, true)} NC` : 'Clear with NC'}
            </button>
          </div>
        ) : (
          <span className="nx-acct-owner-pill">{fa ? 'پاک و بدون سوءپیشینه ✓' : 'Clean record ✓'}</span>
        )}
      </div>

      <div className="nx-bldg-card">
        <h4>🪪 {fa ? 'دریافت گواهینامه رانندگی (در رزومه نمایش داده می‌شود)' : 'Driving Licenses'}</h4>
        {DRIVING_LICENSE_TIERS.map((tier) => {
          const owned = state.certificates.some((c) => String(c.certificate_name || '').includes(`سطح ${tier.level}`));
          const enr = state.enrollments.find((e) => Number(e.license_level) === tier.level);
          const cd = enr ? formatRemainingCountdown(enr.completes_at) : '';
          const ready = enr && !cd;
          return (
            <div className="nx-list-row" key={tier.level}>
              <div>
                <b>{tier.icon} {tier.titleFa}</b>
                <div><small>{fa ? `هزینه: $${formatMoney(tier.fee, true)} · زمان: ${formatMoney(tier.hours, true)} ساعت` : `$${tier.fee} · ${tier.hours}h`}</small></div>
              </div>
              {owned ? (
                <span className="nx-acct-owner-pill">{fa ? 'صادر شده ✓' : 'Issued ✓'}</span>
              ) : ready ? (
                <button type="button" className="nx-bldg-btn" disabled={busy}
                  onClick={() => act(() => claimDrivingLicense(enr.id), fa ? `${tier.titleFa} صادر و به رزومه اضافه شد.` : 'Issued!')}>
                  {fa ? 'دریافت گواهینامه' : 'Claim'}
                </button>
              ) : enr ? (
                <span className="nx-owned-badge">⏳ {cd}</span>
              ) : (
                <button type="button" className="nx-bldg-btn" disabled={busy}
                  onClick={() => act(() => startDrivingLicense(tier.level), fa ? `درخواست ${tier.titleFa} ثبت شد.` : 'Started!')}>
                  {fa ? `دریافت ($${formatMoney(tier.fee, true)})` : `Apply ($${tier.fee})`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TaxiDirectoryView({ fa }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { loadTaxiDirectory().then((d) => { setRows(d); setLoading(false); }); }, []);

  return (
    <div className="nx-bldg-body">
      <div className="nx-bldg-kpis">
        <div className="nx-bldg-kpi"><small>{fa ? 'تعداد شرکت‌های تاکسیرانی' : 'Companies'}</small><b>{formatMoney(rows.length, fa)}</b></div>
        <div className="nx-bldg-kpi"><small>{fa ? 'کل خودروها' : 'Total Cars'}</small><b>{formatMoney(rows.reduce((s, r) => s + Number(r.vehicle_count || 0), 0), fa)}</b></div>
        <div className="nx-bldg-kpi"><small>{fa ? 'تاکسی‌های فعال' : 'Active Taxis'}</small><b>{formatMoney(rows.reduce((s, r) => s + Number(r.active_taxi_count || 0), 0), fa)}</b></div>
      </div>

      <div className="nx-bldg-card">
        <h4>🚕 {fa ? 'رتبه‌بندی شرکت‌های تاکسیرانی (بر اساس درآمد و تعداد خودرو)' : 'Taxi Companies Ranking'}</h4>
        {loading ? <small>{fa ? 'در حال بارگذاری…' : 'Loading…'}</small> : rows.length === 0 ? (
          <small style={{ color: '#94a3b8' }}>{fa ? 'هنوز شرکت تاکسیرانی فعالی ثبت نشده است.' : 'No active taxi companies yet.'}</small>
        ) : rows.map((r, i) => (
          <div className="nx-list-row" key={r.id}>
            <span><b>#{formatMoney(i + 1, fa)} {r.company_name}</b> <small>({r.owner_name})</small></span>
            <small>{fa ? `درآمد: $${formatMoney(r.total_income, true)} · خودرو: ${formatMoney(r.vehicle_count, true)} · فعال: ${formatMoney(r.active_taxi_count, true)}` : `$${r.total_income} · ${r.active_taxi_count}/${r.vehicle_count}`}</small>
          </div>
        ))}
      </div>
    </div>
  );
}


function CarDealerStoreView({ store, fa, onRefreshParent }) {
  const [tab, setTab] = useState('showcase');
  const [catalog, setCatalog] = useState([]);
  const [showcase, setShowcase] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState(null);
  const [priceDrafts, setPriceDrafts] = useState({});
  const isOwner = Boolean(store?.is_mine);

  async function refreshShowcase() {
    const res = await loadCarDealerShowcase(store.id, fa);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); setShowcase([]); return; }
    setShowcase(res.data);
  }

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadCarDealerShowcase(store.id, fa).then((res) => {
      if (!alive) return;
      setLoading(false);
      if (!res.ok) { setNotice({ type: 'error', text: res.error }); setShowcase([]); }
      else setShowcase(res.data);
    });
    return () => { alive = false; };
  }, [store.id, fa]);

  async function openCatalog() {
    if (!isOwner) return;
    setTab('catalog'); setCatalogLoading(true); setNotice(null);
    const res = await loadBusinessPurchaseCatalog(store.id, fa);
    setCatalogLoading(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); setCatalog([]); return; }
    setCatalog(res.data);
  }

  async function buyStock(product) {
    if (!isOwner || busyId) return;
    setBusyId(product.id); setNotice(null);
    const res = await purchaseBusinessProduct({ storeId: store.id, productId: product.id, qty: 1 }, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: fa ? 'خودرو خریداری و به ویترین نمایشگاه اضافه شد.' : 'Vehicle purchased and added to the showroom.' });
    await Promise.all([refreshShowcase(), onRefreshParent?.()]);
  }

  async function buyShowcaseCar(item) {
    if (isOwner || busyId) return;
    setBusyId(item.id); setNotice(null);
    const res = await buyCarDealerShowcaseCar(store.id, item.id, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: fa ? 'خودرو با پلاک ' + (res.data?.plate || '—') + ' خریداری و به پارکینگ شما منتقل شد.' : 'Vehicle purchased · ' + (res.data?.plate || '') });
    await Promise.all([refreshShowcase(), onRefreshParent?.()]);
  }

  async function saveSalePrice(item) {
    const nextPrice = Math.floor(Number(priceDrafts[item.id] ?? item.sale_price));
    if (!Number.isFinite(nextPrice) || nextPrice < Number(item.purchase_price) || nextPrice > Math.ceil(Number(item.purchase_price) * 1.2)) {
      setNotice({ type: 'error', text: fa ? 'قیمت فروش باید بین قیمت خرید و حداکثر ۲۰٪ بیشتر از آن باشد.' : 'Sale price must be between cost and 20% above cost.' });
      return;
    }
    setBusyId(item.id);
    const res = await updateCarDealerShowcasePrice(item.id, nextPrice, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: fa ? 'قیمت ویترین به‌روزرسانی شد.' : 'Showcase price updated.' });
    await refreshShowcase();
  }

  const carLabel = (item) => {
    const brand = String(item?.metadata?.brand || '').trim();
    const model = String(item?.metadata?.model || '').trim();
    return [brand, model].filter(Boolean).join(' ') || item?.name || item?.item_name || 'Vehicle';
  };

  return (
    <div className="nx-bldg-body nx-car-dealer-body">
      <div className="nx-car-dealer-title">
        <div><small>NEXORA MOTORS</small><h3>{store.store_name}</h3></div>
        <span>{fa ? 'نمایشگاه خودرو' : 'CAR DEALERSHIP'}</span>
      </div>
      {isOwner && (
        <div className="nx-car-dealer-tabs">
          <button type="button" className={tab === 'showcase' ? 'is-active' : ''} onClick={() => { setTab('showcase'); setNotice(null); }}>{fa ? 'ویترین من' : 'My Showroom'}</button>
          <button type="button" className={tab === 'catalog' ? 'is-active' : ''} onClick={openCatalog}>{fa ? 'خرید خودرو' : 'Buy Stock'}</button>
        </div>
      )}
      {notice && <div className={notice.type === 'success' ? 'nx-job-notice is-ok' : 'nx-job-notice is-err'}>{notice.text}</div>}

      {tab === 'catalog' && isOwner ? (
        catalogLoading ? <div className="nx-adm-empty">{fa ? 'در حال دریافت کاتالوگ خودروها…' : 'Loading catalog…'}</div> :
        catalog.length === 0 ? <div className="nx-adm-empty">{fa ? 'در حال حاضر خودروی فعالی برای خرید وجود ندارد.' : 'No active vehicles available.'}</div> :
        <div className="nx-car-dealer-grid">
          {catalog.map((product) => (
            <article className="nx-car-dealer-card" key={product.id}>
              <img src={product.image_url} alt={carLabel(product)} />
              <div className="nx-car-dealer-card-copy"><b>{carLabel(product)}</b><small>{fa ? 'قیمت خرید عمده' : 'Wholesale price'}</small><strong>{'
  const [section, setSection] = useState(initialSection);
  const [stores, setStores] = useState([]);
  const [realtors, setRealtors] = useState([]);
  const [listings, setListings] = useState([]);
  const [pickedRealtor, setPickedRealtor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setSection(initialSection);
    setPickedRealtor(null);
  }, [initialSection]);

  useEffect(() => {
    loadShopDirectory().then(setStores);
    loadRealtorDirectory().then((res) => setRealtors(res?.realtors || []));
    if (userId) loadRealtorMarketplace(userId, []).then((m) => setListings(m?.activeListings || []));
  }, [userId]);

  async function act(fn, okMsg) {
    setBusy(true); setNotice(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: okMsg });
    if (onRefreshParent) onRefreshParent();
  }

  return (
    <div className="nx-bldg-body">
      {section !== 'hub' && (
        <button type="button" className="nx-bldg-btn is-secondary" style={{ alignSelf: 'flex-start' }} onClick={() => { setSection('hub'); setPickedRealtor(null); setNotice(null); }}>
          {fa ? '← بازگشت به فهرست فروشگاه‌ها' : '← Back to Shops'}
        </button>
      )}
      {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

      {section === 'hub' && (
        <>
          <div className="nx-shop-hub-grid">
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('mobile')}><span>📱</span><b>{fa ? 'موبایل فروشی' : 'Mobile Shop'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('jewelry')}><span>💎</span><b>{fa ? 'جواهرات' : 'Jewelry'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('car_dealer')}><span>🚗</span><b>{fa ? 'نمایشگاه خودرو' : 'Car Dealership'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('realtor')}><span>🏠</span><b>{fa ? 'مشاور املاک' : 'Real Estate'}</b></button>
          </div>
          {stores.length > 0 && (
            <div className="nx-bldg-card">
              <h4>{fa ? 'فروشگاه‌های ثبت‌شده بازیکنان' : 'Player Stores'}</h4>
              {stores.map((s) => (
                <div className="nx-list-row" key={s.id}>
                  <b>{s.store_name}</b>
                  <button type="button" className="nx-bldg-btn is-secondary"
                    onClick={() => setSection(s.store_type === 'car_dealer' ? 'car_dealer' : s.category === 'jewelry' ? 'jewelry' : 'mobile')}>
                    {fa ? 'ورود' : 'Enter'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {section === 'mobile' && (
        <div className="nx-item-grid">
          {SHOP_MOBILE_LIST.map((m) => (
            <article className="nx-item-card" key={m.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{m.icon}</span><div className="nx-item-name">{m.name}</div></div>
              <div className="nx-item-price">${formatMoney(m.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyShopMobile(m), fa ? `«${m.name}» خریداری شد و به پنل مدیریت (موبایل من) اضافه شد.` : 'Purchased!')}>
                {fa ? 'خرید' : 'Buy'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'jewelry' && (
        <div className="nx-item-grid">
          {SHOP_JEWELRY_LIST.map((j) => (
            <article className="nx-item-card" key={j.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{j.icon}</span><div className="nx-item-name">{j.name}</div></div>
              <div className="nx-item-price">${formatMoney(j.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyShopJewelry(j), fa ? `«${j.name}» خریداری شد و در گاو صندوق من قرار گرفت.` : 'Purchased!')}>
                {fa ? 'خرید' : 'Buy'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'car_dealer' && (
        <div className="nx-item-grid">
          {SHOP_CAR_LIST.map((c) => (
            <article className="nx-item-card" key={c.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{c.icon}</span><div><div className="nx-item-name">{c.name}</div><small>{c.tier}</small></div></div>
              <div className="nx-item-price">${formatMoney(c.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyDealershipCar(c), fa ? `«${c.name}» خریداری شد و به پارکینگ من اضافه شد.` : 'Car bought!')}>
                {fa ? 'خرید خودرو' : 'Buy Car'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'realtor' && (
        pickedRealtor ? (
          <div className="nx-bldg-card">
            <div className="nx-bldg-row" style={{ justifyContent: 'space-between' }}>
              <h4>🏠 {fa ? `آگهی‌های مشاور: ${pickedRealtor.display_name}` : pickedRealtor.display_name}</h4>
              <button type="button" className="nx-bldg-btn is-secondary" onClick={() => setPickedRealtor(null)}>{fa ? 'لیست مشاوران' : 'Back'}</button>
            </div>
            {listings.filter((l) => l.realtor_id === pickedRealtor.user_id).length === 0 ? (
              <small style={{ color: '#94a3b8' }}>{fa ? 'این مشاور در حال حاضر آگهی فعالی ندارد.' : 'No active listings.'}</small>
            ) : listings.filter((l) => l.realtor_id === pickedRealtor.user_id).map((l) => (
              <div className="nx-list-row" key={l.id}>
                <span><b>{l.buildingName} · واحد {l.unitNumber}</b> <small>${formatMoney(l.sale_price, fa)}</small></span>
                <button type="button" className="nx-bldg-btn" disabled={busy}
                  onClick={() => act(() => buyRealtorListing(l.id, fa), fa ? 'ملک خریداری شد و به املاک من اضافه شد.' : 'Property purchased!')}>
                  {fa ? 'خرید ملک' : 'Buy'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="nx-bldg-card">
            <h4>{fa ? 'لیست مشاوران املاک فعال' : 'Active Realtors'}</h4>
            {realtors.length === 0 ? (
              <small style={{ color: '#94a3b8' }}>{fa ? 'هنوز مشاور املاک فعالی وجود ندارد.' : 'No active realtors.'}</small>
            ) : realtors.map((r) => (
              <button type="button" className="nx-list-row" style={{ cursor: 'pointer', width: '100%' }} key={r.user_id} onClick={() => setPickedRealtor(r)}>
                <b>{r.display_name}</b>
                <small>{formatStarString(r.rating_avg)} {Number(r.rating_avg || 0).toFixed(1)} · {fa ? `${formatMoney(r.active_listings_count || 0, true)} آگهی` : `${r.active_listings_count || 0} listings`}</small>
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}

export default function CityBuildingModal({ buildingType, session, fa = true, onClose, onRefreshParent, onOpenMobileBank }) {
  if (!buildingType) return null;
  const userId = session?.user?.id;
  const metaMap = {
    bank: { title: fa ? 'بانک مرکزی نکسورا' : 'Nexora Central Bank', sub: 'BANKING' },
    townhall: { title: fa ? 'شهرداری نکسورا' : 'City Hall / Municipality', sub: 'MUNICIPALITY' },
    police: { title: fa ? 'اداره پلیس نکسورا' : 'Nexora Police Dept', sub: 'POLICE' },
    hospital: { title: fa ? 'بیمارستان نکسورا' : 'Nexora Hospital', sub: 'HOSPITAL' },
    taxi: { title: fa ? 'شرکت‌های تاکسیرانی' : 'Taxi Companies', sub: 'TAXI DIRECTORY' },
    shop: { title: fa ? 'فروشگاه‌های شهر نکسورا' : 'Nexora Shops', sub: 'SHOPS & DEALERS' },
    realtor: { title: fa ? 'مشاوران املاک نکسورا' : 'Real Estate Agents', sub: 'REALTORS' },
  };
  const meta = metaMap[buildingType] || { title: buildingType, sub: 'BUILDING' };

  return (
    <div className="nx-bldg-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="nx-bldg-modal" role="dialog" aria-modal="true" aria-label={meta.title} dir={fa ? 'rtl' : 'ltr'}>
        <header className="nx-bldg-head">
          <div>
            <h2>{meta.title}</h2>
            <small>{meta.sub}</small>
          </div>
          <button type="button" className="nx-bldg-close" onClick={onClose} aria-label="Close">×</button>
        </header>
        {!userId && buildingType !== 'hospital' ? (
          <div className="nx-bldg-body"><p className="nx-submodal-hint">{fa ? 'برای استفاده از خدمات این سازه ابتدا وارد حساب کاربری خود شوید.' : 'Sign in first.'}</p></div>
        ) : buildingType === 'bank' ? (
          <BankView userId={userId} fa={fa} onRefreshParent={onRefreshParent} onOpenMobileBank={onOpenMobileBank} />
        ) : buildingType === 'townhall' ? (
          <MunicipalityView userId={userId} fa={fa} onRefreshParent={onRefreshParent} />
        ) : buildingType === 'police' ? (
          <PoliceView userId={userId} fa={fa} onRefreshParent={onRefreshParent} />
        ) : buildingType === 'hospital' ? (
          <div className="nx-bldg-body"><p className="nx-submodal-hint">{fa ? 'فعلاً محتوایی برای نمایش وجود ندارد.' : 'Coming soon.'}</p></div>
        ) : buildingType === 'taxi' ? (
          <TaxiDirectoryView fa={fa} />
        ) : (
          <ShopHubView userId={userId} initialSection={buildingType === 'realtor' ? 'realtor' : 'hub'} fa={fa} onRefreshParent={onRefreshParent} />
        )}
      </section>
    </div>
  );
}
}{formatMoney(product.price, fa)}</strong></div>
              <button type="button" className="nx-bldg-btn" disabled={Boolean(busyId)} onClick={() => buyStock(product)}>
                {busyId === product.id ? (fa ? 'در حال خرید…' : 'Buying…') : (fa ? 'خرید برای ویترین' : 'Buy for showroom')}
              </button>
            </article>
          ))}
        </div>
      ) : (
        loading ? <div className="nx-adm-empty">{fa ? 'در حال بارگذاری ویترین…' : 'Loading showroom…'}</div> :
        showcase.length === 0 ? <div className="nx-adm-empty">{fa ? 'این نمایشگاه هنوز خودرویی برای فروش ندارد.' : 'No vehicles in this showroom yet.'}</div> :
        <div className="nx-car-dealer-grid">
          {showcase.map((item) => (
            <article className="nx-car-dealer-card" key={item.id}>
              <img src={item.image_url} alt={carLabel(item)} />
              <div className="nx-car-dealer-card-copy">
                <b>{carLabel(item)}</b>
                <small>{fa ? 'موجودی: ' + formatMoney(item.stock_qty, true) + ' دستگاه' : 'Stock: ' + item.stock_qty}</small>
                <strong>{'
  const [section, setSection] = useState(initialSection);
  const [stores, setStores] = useState([]);
  const [realtors, setRealtors] = useState([]);
  const [listings, setListings] = useState([]);
  const [pickedRealtor, setPickedRealtor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setSection(initialSection);
    setPickedRealtor(null);
  }, [initialSection]);

  useEffect(() => {
    loadShopDirectory().then(setStores);
    loadRealtorDirectory().then((res) => setRealtors(res?.realtors || []));
    if (userId) loadRealtorMarketplace(userId, []).then((m) => setListings(m?.activeListings || []));
  }, [userId]);

  async function act(fn, okMsg) {
    setBusy(true); setNotice(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: okMsg });
    if (onRefreshParent) onRefreshParent();
  }

  return (
    <div className="nx-bldg-body">
      {section !== 'hub' && (
        <button type="button" className="nx-bldg-btn is-secondary" style={{ alignSelf: 'flex-start' }} onClick={() => { setSection('hub'); setPickedRealtor(null); setNotice(null); }}>
          {fa ? '← بازگشت به فهرست فروشگاه‌ها' : '← Back to Shops'}
        </button>
      )}
      {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

      {section === 'hub' && (
        <>
          <div className="nx-shop-hub-grid">
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('mobile')}><span>📱</span><b>{fa ? 'موبایل فروشی' : 'Mobile Shop'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('jewelry')}><span>💎</span><b>{fa ? 'جواهرات' : 'Jewelry'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('car_dealer')}><span>🚗</span><b>{fa ? 'نمایشگاه خودرو' : 'Car Dealership'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('realtor')}><span>🏠</span><b>{fa ? 'مشاور املاک' : 'Real Estate'}</b></button>
          </div>
          {stores.length > 0 && (
            <div className="nx-bldg-card">
              <h4>{fa ? 'فروشگاه‌های ثبت‌شده بازیکنان' : 'Player Stores'}</h4>
              {stores.map((s) => (
                <div className="nx-list-row" key={s.id}>
                  <b>{s.store_name}</b>
                  <button type="button" className="nx-bldg-btn is-secondary"
                    onClick={() => setSection(s.store_type === 'car_dealer' ? 'car_dealer' : s.category === 'jewelry' ? 'jewelry' : 'mobile')}>
                    {fa ? 'ورود' : 'Enter'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {section === 'mobile' && (
        <div className="nx-item-grid">
          {SHOP_MOBILE_LIST.map((m) => (
            <article className="nx-item-card" key={m.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{m.icon}</span><div className="nx-item-name">{m.name}</div></div>
              <div className="nx-item-price">${formatMoney(m.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyShopMobile(m), fa ? `«${m.name}» خریداری شد و به پنل مدیریت (موبایل من) اضافه شد.` : 'Purchased!')}>
                {fa ? 'خرید' : 'Buy'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'jewelry' && (
        <div className="nx-item-grid">
          {SHOP_JEWELRY_LIST.map((j) => (
            <article className="nx-item-card" key={j.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{j.icon}</span><div className="nx-item-name">{j.name}</div></div>
              <div className="nx-item-price">${formatMoney(j.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyShopJewelry(j), fa ? `«${j.name}» خریداری شد و در گاو صندوق من قرار گرفت.` : 'Purchased!')}>
                {fa ? 'خرید' : 'Buy'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'car_dealer' && (
        <div className="nx-item-grid">
          {SHOP_CAR_LIST.map((c) => (
            <article className="nx-item-card" key={c.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{c.icon}</span><div><div className="nx-item-name">{c.name}</div><small>{c.tier}</small></div></div>
              <div className="nx-item-price">${formatMoney(c.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyDealershipCar(c), fa ? `«${c.name}» خریداری شد و به پارکینگ من اضافه شد.` : 'Car bought!')}>
                {fa ? 'خرید خودرو' : 'Buy Car'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'realtor' && (
        pickedRealtor ? (
          <div className="nx-bldg-card">
            <div className="nx-bldg-row" style={{ justifyContent: 'space-between' }}>
              <h4>🏠 {fa ? `آگهی‌های مشاور: ${pickedRealtor.display_name}` : pickedRealtor.display_name}</h4>
              <button type="button" className="nx-bldg-btn is-secondary" onClick={() => setPickedRealtor(null)}>{fa ? 'لیست مشاوران' : 'Back'}</button>
            </div>
            {listings.filter((l) => l.realtor_id === pickedRealtor.user_id).length === 0 ? (
              <small style={{ color: '#94a3b8' }}>{fa ? 'این مشاور در حال حاضر آگهی فعالی ندارد.' : 'No active listings.'}</small>
            ) : listings.filter((l) => l.realtor_id === pickedRealtor.user_id).map((l) => (
              <div className="nx-list-row" key={l.id}>
                <span><b>{l.buildingName} · واحد {l.unitNumber}</b> <small>${formatMoney(l.sale_price, fa)}</small></span>
                <button type="button" className="nx-bldg-btn" disabled={busy}
                  onClick={() => act(() => buyRealtorListing(l.id, fa), fa ? 'ملک خریداری شد و به املاک من اضافه شد.' : 'Property purchased!')}>
                  {fa ? 'خرید ملک' : 'Buy'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="nx-bldg-card">
            <h4>{fa ? 'لیست مشاوران املاک فعال' : 'Active Realtors'}</h4>
            {realtors.length === 0 ? (
              <small style={{ color: '#94a3b8' }}>{fa ? 'هنوز مشاور املاک فعالی وجود ندارد.' : 'No active realtors.'}</small>
            ) : realtors.map((r) => (
              <button type="button" className="nx-list-row" style={{ cursor: 'pointer', width: '100%' }} key={r.user_id} onClick={() => setPickedRealtor(r)}>
                <b>{r.display_name}</b>
                <small>{formatStarString(r.rating_avg)} {Number(r.rating_avg || 0).toFixed(1)} · {fa ? `${formatMoney(r.active_listings_count || 0, true)} آگهی` : `${r.active_listings_count || 0} listings`}</small>
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}

export default function CityBuildingModal({ buildingType, session, fa = true, onClose, onRefreshParent, onOpenMobileBank }) {
  if (!buildingType) return null;
  const userId = session?.user?.id;
  const metaMap = {
    bank: { title: fa ? 'بانک مرکزی نکسورا' : 'Nexora Central Bank', sub: 'BANKING' },
    townhall: { title: fa ? 'شهرداری نکسورا' : 'City Hall / Municipality', sub: 'MUNICIPALITY' },
    police: { title: fa ? 'اداره پلیس نکسورا' : 'Nexora Police Dept', sub: 'POLICE' },
    hospital: { title: fa ? 'بیمارستان نکسورا' : 'Nexora Hospital', sub: 'HOSPITAL' },
    taxi: { title: fa ? 'شرکت‌های تاکسیرانی' : 'Taxi Companies', sub: 'TAXI DIRECTORY' },
    shop: { title: fa ? 'فروشگاه‌های شهر نکسورا' : 'Nexora Shops', sub: 'SHOPS & DEALERS' },
    realtor: { title: fa ? 'مشاوران املاک نکسورا' : 'Real Estate Agents', sub: 'REALTORS' },
  };
  const meta = metaMap[buildingType] || { title: buildingType, sub: 'BUILDING' };

  return (
    <div className="nx-bldg-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="nx-bldg-modal" role="dialog" aria-modal="true" aria-label={meta.title} dir={fa ? 'rtl' : 'ltr'}>
        <header className="nx-bldg-head">
          <div>
            <h2>{meta.title}</h2>
            <small>{meta.sub}</small>
          </div>
          <button type="button" className="nx-bldg-close" onClick={onClose} aria-label="Close">×</button>
        </header>
        {!userId && buildingType !== 'hospital' ? (
          <div className="nx-bldg-body"><p className="nx-submodal-hint">{fa ? 'برای استفاده از خدمات این سازه ابتدا وارد حساب کاربری خود شوید.' : 'Sign in first.'}</p></div>
        ) : buildingType === 'bank' ? (
          <BankView userId={userId} fa={fa} onRefreshParent={onRefreshParent} onOpenMobileBank={onOpenMobileBank} />
        ) : buildingType === 'townhall' ? (
          <MunicipalityView userId={userId} fa={fa} onRefreshParent={onRefreshParent} />
        ) : buildingType === 'police' ? (
          <PoliceView userId={userId} fa={fa} onRefreshParent={onRefreshParent} />
        ) : buildingType === 'hospital' ? (
          <div className="nx-bldg-body"><p className="nx-submodal-hint">{fa ? 'فعلاً محتوایی برای نمایش وجود ندارد.' : 'Coming soon.'}</p></div>
        ) : buildingType === 'taxi' ? (
          <TaxiDirectoryView fa={fa} />
        ) : (
          <ShopHubView userId={userId} initialSection={buildingType === 'realtor' ? 'realtor' : 'hub'} fa={fa} onRefreshParent={onRefreshParent} />
        )}
      </section>
    </div>
  );
}
}{formatMoney(item.sale_price, fa)}</strong>
              </div>
              {isOwner ? (
                <div className="nx-car-dealer-price-edit">
                  <input type="number" min={item.purchase_price} max={Math.ceil(Number(item.purchase_price) * 1.2)}
                    value={priceDrafts[item.id] ?? item.sale_price}
                    onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    aria-label={fa ? 'قیمت فروش خودرو' : 'Vehicle sale price'} />
                  <button type="button" className="nx-bldg-btn is-secondary" disabled={Boolean(busyId)} onClick={() => saveSalePrice(item)}>{fa ? 'ثبت قیمت' : 'Save price'}</button>
                </div>
              ) : (
                <button type="button" className="nx-bldg-btn" disabled={Boolean(busyId)} onClick={() => buyShowcaseCar(item)}>
                  {busyId === item.id ? (fa ? 'در حال خرید…' : 'Buying…') : (fa ? 'خرید خودرو' : 'Buy vehicle')}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ShopHubView({ userId, initialSection = 'hub', fa, onRefreshParent }) {
  const [section, setSection] = useState(initialSection);
  const [stores, setStores] = useState([]);
  const [realtors, setRealtors] = useState([]);
  const [listings, setListings] = useState([]);
  const [pickedRealtor, setPickedRealtor] = useState(null);
  const [pickedDealer, setPickedDealer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setSection(initialSection);
    setPickedRealtor(null);
    setPickedDealer(null);
  }, [initialSection]);

  useEffect(() => {
    loadShopDirectory().then(setStores);
    loadRealtorDirectory().then((res) => setRealtors(res?.realtors || []));
    if (userId) loadRealtorMarketplace(userId, []).then((m) => setListings(m?.activeListings || []));
  }, [userId]);

  async function act(fn, okMsg) {
    setBusy(true); setNotice(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: okMsg });
    if (onRefreshParent) onRefreshParent();
  }

  return (
    <div className="nx-bldg-body">
      {section !== 'hub' && (
        <button type="button" className="nx-bldg-btn is-secondary" style={{ alignSelf: 'flex-start' }} onClick={() => {
          if (section === 'car_dealer' && pickedDealer) { setPickedDealer(null); setNotice(null); }
          else { setSection('hub'); setPickedRealtor(null); setPickedDealer(null); setNotice(null); }
        }}>
          {section === 'car_dealer' && pickedDealer ? (fa ? '← بازگشت به نمایشگاه‌ها' : '← Back to Dealerships') : (fa ? '← بازگشت به فهرست فروشگاه‌ها' : '← Back to Shops')}
        </button>
      )}
      {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

      {section === 'hub' && (
        <>
          <div className="nx-shop-hub-grid">
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('mobile')}><span>📱</span><b>{fa ? 'موبایل فروشی' : 'Mobile Shop'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('jewelry')}><span>💎</span><b>{fa ? 'جواهرات' : 'Jewelry'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('car_dealer')}><span>🚗</span><b>{fa ? 'نمایشگاه خودرو' : 'Car Dealership'}</b></button>
            <button type="button" className="nx-shop-hub-btn" onClick={() => setSection('realtor')}><span>🏠</span><b>{fa ? 'مشاور املاک' : 'Real Estate'}</b></button>
          </div>
          {stores.length > 0 && (
            <div className="nx-bldg-card">
              <h4>{fa ? 'فروشگاه‌های ثبت‌شده بازیکنان' : 'Player Stores'}</h4>
              {stores.map((s) => (
                <div className="nx-list-row" key={s.id}>
                  <b>{s.store_name}</b>
                  <button type="button" className="nx-bldg-btn is-secondary"
                    onClick={() => {
                      if (s.store_type === 'car_dealer') { setPickedDealer(s); setSection('car_dealer'); }
                      else setSection(s.category === 'jewelry' ? 'jewelry' : 'mobile');
                    }}>
                    {fa ? 'ورود' : 'Enter'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {section === 'mobile' && (
        <div className="nx-item-grid">
          {SHOP_MOBILE_LIST.map((m) => (
            <article className="nx-item-card" key={m.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{m.icon}</span><div className="nx-item-name">{m.name}</div></div>
              <div className="nx-item-price">${formatMoney(m.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyShopMobile(m), fa ? `«${m.name}» خریداری شد و به پنل مدیریت (موبایل من) اضافه شد.` : 'Purchased!')}>
                {fa ? 'خرید' : 'Buy'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'jewelry' && (
        <div className="nx-item-grid">
          {SHOP_JEWELRY_LIST.map((j) => (
            <article className="nx-item-card" key={j.key}>
              <div className="nx-item-top"><span className="nx-item-emoji">{j.icon}</span><div className="nx-item-name">{j.name}</div></div>
              <div className="nx-item-price">${formatMoney(j.price, fa)}</div>
              <button type="button" className="nx-bldg-btn" disabled={busy}
                onClick={() => act(() => buyShopJewelry(j), fa ? `«${j.name}» خریداری شد و در گاو صندوق من قرار گرفت.` : 'Purchased!')}>
                {fa ? 'خرید' : 'Buy'}
              </button>
            </article>
          ))}
        </div>
      )}

      {section === 'car_dealer' && (
        pickedDealer ? (
          <CarDealerStoreView store={pickedDealer} fa={fa} onRefreshParent={onRefreshParent} />
        ) : (
          <div className="nx-bldg-card">
            <h4>{fa ? 'نمایشگاه‌های فعال شهر' : 'Active Dealerships'}</h4>
            {stores.filter((s) => s.store_type === 'car_dealer').length === 0 ? (
              <small>{fa ? 'هنوز نمایشگاه خودروی فعالی ثبت نشده است.' : 'No active dealerships yet.'}</small>
            ) : stores.filter((s) => s.store_type === 'car_dealer').map((s) => (
              <div className="nx-list-row" key={s.id}>
                <span><b>{s.store_name}</b><small>{s.owner_name || ''}</small></span>
                <button type="button" className="nx-bldg-btn" onClick={() => setPickedDealer(s)}>{fa ? 'ورود به نمایشگاه' : 'Enter'}</button>
              </div>
            ))}
          </div>
        )
      )}

      {section === 'realtor' && (
        pickedRealtor ? (
          <div className="nx-bldg-card">
            <div className="nx-bldg-row" style={{ justifyContent: 'space-between' }}>
              <h4>🏠 {fa ? `آگهی‌های مشاور: ${pickedRealtor.display_name}` : pickedRealtor.display_name}</h4>
              <button type="button" className="nx-bldg-btn is-secondary" onClick={() => setPickedRealtor(null)}>{fa ? 'لیست مشاوران' : 'Back'}</button>
            </div>
            {listings.filter((l) => l.realtor_id === pickedRealtor.user_id).length === 0 ? (
              <small style={{ color: '#94a3b8' }}>{fa ? 'این مشاور در حال حاضر آگهی فعالی ندارد.' : 'No active listings.'}</small>
            ) : listings.filter((l) => l.realtor_id === pickedRealtor.user_id).map((l) => (
              <div className="nx-list-row" key={l.id}>
                <span><b>{l.buildingName} · واحد {l.unitNumber}</b> <small>${formatMoney(l.sale_price, fa)}</small></span>
                <button type="button" className="nx-bldg-btn" disabled={busy}
                  onClick={() => act(() => buyRealtorListing(l.id, fa), fa ? 'ملک خریداری شد و به املاک من اضافه شد.' : 'Property purchased!')}>
                  {fa ? 'خرید ملک' : 'Buy'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="nx-bldg-card">
            <h4>{fa ? 'لیست مشاوران املاک فعال' : 'Active Realtors'}</h4>
            {realtors.length === 0 ? (
              <small style={{ color: '#94a3b8' }}>{fa ? 'هنوز مشاور املاک فعالی وجود ندارد.' : 'No active realtors.'}</small>
            ) : realtors.map((r) => (
              <button type="button" className="nx-list-row" style={{ cursor: 'pointer', width: '100%' }} key={r.user_id} onClick={() => setPickedRealtor(r)}>
                <b>{r.display_name}</b>
                <small>{formatStarString(r.rating_avg)} {Number(r.rating_avg || 0).toFixed(1)} · {fa ? `${formatMoney(r.active_listings_count || 0, true)} آگهی` : `${r.active_listings_count || 0} listings`}</small>
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}

export default function CityBuildingModal({ buildingType, session, fa = true, onClose, onRefreshParent, onOpenMobileBank }) {
  if (!buildingType) return null;
  const userId = session?.user?.id;
  const metaMap = {
    bank: { title: fa ? 'بانک مرکزی نکسورا' : 'Nexora Central Bank', sub: 'BANKING' },
    townhall: { title: fa ? 'شهرداری نکسورا' : 'City Hall / Municipality', sub: 'MUNICIPALITY' },
    police: { title: fa ? 'اداره پلیس نکسورا' : 'Nexora Police Dept', sub: 'POLICE' },
    hospital: { title: fa ? 'بیمارستان نکسورا' : 'Nexora Hospital', sub: 'HOSPITAL' },
    taxi: { title: fa ? 'شرکت‌های تاکسیرانی' : 'Taxi Companies', sub: 'TAXI DIRECTORY' },
    shop: { title: fa ? 'فروشگاه‌های شهر نکسورا' : 'Nexora Shops', sub: 'SHOPS & DEALERS' },
    realtor: { title: fa ? 'مشاوران املاک نکسورا' : 'Real Estate Agents', sub: 'REALTORS' },
  };
  const meta = metaMap[buildingType] || { title: buildingType, sub: 'BUILDING' };

  return (
    <div className="nx-bldg-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="nx-bldg-modal" role="dialog" aria-modal="true" aria-label={meta.title} dir={fa ? 'rtl' : 'ltr'}>
        <header className="nx-bldg-head">
          <div>
            <h2>{meta.title}</h2>
            <small>{meta.sub}</small>
          </div>
          <button type="button" className="nx-bldg-close" onClick={onClose} aria-label="Close">×</button>
        </header>
        {!userId && buildingType !== 'hospital' ? (
          <div className="nx-bldg-body"><p className="nx-submodal-hint">{fa ? 'برای استفاده از خدمات این سازه ابتدا وارد حساب کاربری خود شوید.' : 'Sign in first.'}</p></div>
        ) : buildingType === 'bank' ? (
          <BankView userId={userId} fa={fa} onRefreshParent={onRefreshParent} onOpenMobileBank={onOpenMobileBank} />
        ) : buildingType === 'townhall' ? (
          <MunicipalityView userId={userId} fa={fa} onRefreshParent={onRefreshParent} />
        ) : buildingType === 'police' ? (
          <PoliceView userId={userId} fa={fa} onRefreshParent={onRefreshParent} />
        ) : buildingType === 'hospital' ? (
          <div className="nx-bldg-body"><p className="nx-submodal-hint">{fa ? 'فعلاً محتوایی برای نمایش وجود ندارد.' : 'Coming soon.'}</p></div>
        ) : buildingType === 'taxi' ? (
          <TaxiDirectoryView fa={fa} />
        ) : (
          <ShopHubView userId={userId} initialSection={buildingType === 'realtor' ? 'realtor' : 'hub'} fa={fa} onRefreshParent={onRefreshParent} />
        )}
      </section>
    </div>
  );
}
