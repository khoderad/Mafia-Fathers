import { useEffect, useMemo, useState } from 'react';
import {
  BLACK_MARKET_CATALOG,
  CAR_DEALER_CATALOG,
  GUN_SHOP_CATALOG,
  OWNED_JOB_META,
  getOwnedJobXpProgress,
  STORE_WHOLESALE_CATALOG,
  actOnStoreEmployee,
  addTaxiManagedVehicle,
  buyPlayerWeapon,
  buyWholesaleItem,
  formatRemainingCountdown,
  joinGroupBankHeist,
  payTaxiService,
  removeShowcaseItem,
  runOwnedJobTask,
  sellTaxiVehicle,
  sendMobileBankTransfer,
  startGroupBankHeist,
  toggleTaxiVehicle,
  updateShowcasePrice,
  withdrawTaxiEarnings,
} from '../services/ownedJobsData.js';
import { formatMoney } from '../services/playerData.js';
import {
  isCentralCatalogStore,
  loadBusinessPurchaseCatalog,
  purchaseBusinessProduct,
} from '../services/productCatalogData.js';

const STORE_CATEGORY_LABELS = {
  jewelry: 'جواهرات',
  mobile: 'موبایل فروشی',
  fashion: 'بوتیک لباس',
  auto_parts: 'لوازم خودرو',
  grocery: 'مواد غذایی',
};

function formatDateFa(iso, fa) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(fa ? 'fa-IR' : 'en-US');
  } catch {
    return '—';
  }
}

export function MobileBankModal({ open, onClose, fa = true, onSuccess }) {
  const [username, setUsername] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  if (!open) return null;

  async function handleSend(e) {
    e.preventDefault();
    if (!username.trim() || Number(amount) <= 0 || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await sendMobileBankTransfer(username.trim(), Number(amount));
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.error });
      return;
    }
    const feeTxt = res.data?.same_family
      ? (fa ? 'بدون کارمزد (داخل فمیلی)' : '0% fee (same family)')
      : (fa ? `کارمزد ۱٪: $${formatMoney(res.data?.fee || 0, true)}` : `1% fee: $${res.data?.fee || 0}`);
    setNotice({
      type: 'success',
      text: fa
        ? `مبلغ $${formatMoney(res.data?.amount || amount, true)} منتقل شد (${feeTxt}).`
        : `Sent $${res.data?.amount || amount} (${feeTxt}).`,
    });
    setAmount('');
    if (onSuccess) onSuccess(res.data);
  }

  return (
    <div className="nx-submodal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="nx-submodal-card" onSubmit={handleSend} dir={fa ? 'rtl' : 'ltr'}>
        <div className="nx-submodal-head">
          <h3>📱 {fa ? 'همراه بانک نکسورا (فعال ۲۴ ساعته)' : 'Nexora Mobile Banking (24/7)'}</h3>
          <button type="button" className="nx-submodal-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <p className="nx-submodal-hint">
          {fa
            ? 'در ساعات شب که شعب بانک و شهرداری تعطیل هستند، می‌توانید از همراه بانک برای انتقال پول استفاده کنید. انتقال درون فمیلی بدون کارمزد و خارج از فمیلی دارای ۱٪ کارمزد است.'
            : 'Available even when Bank & Municipality are closed at night. 0% fee inside the same family; 1% fee outside.'}
        </p>
        <label className="nx-submodal-field">
          <span>{fa ? 'نام کاربری گیرنده' : 'Recipient username'}</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={fa ? 'مثال: alex_nexora' : 'e.g. alex_nexora'}
            required
          />
        </label>
        <label className="nx-submodal-field">
          <span>{fa ? 'مبلغ انتقال (دلار)' : 'Amount (USD)'}</span>
          <input
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="500"
            required
          />
        </label>
        {notice && (
          <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
            {notice.text}
          </div>
        )}
        <div className="nx-mini-actions">
          <button type="submit" className="nx-task-btn" disabled={busy || !username.trim() || Number(amount) <= 0}>
            {busy ? (fa ? 'در حال انتقال…' : 'Sending…') : (fa ? 'ارسال وجه' : 'Send Transfer')}
          </button>
        </div>
      </form>
    </div>
  );
}

function BlackMarketModal({ open, onClose, fa, onRefresh, onNotice }) {
  const [busyKey, setBusyKey] = useState('');
  if (!open) return null;

  async function handleBuy(w) {
    setBusyKey(w.key);
    const res = await buyPlayerWeapon({
      key: w.key,
      name: w.name,
      kind: w.kind,
      source: 'black_market',
      price: w.price,
    });
    setBusyKey('');
    if (!res.ok) {
      onNotice({ type: 'error', text: res.error });
      return;
    }
    onNotice({
      type: 'success',
      text: fa
        ? `سلاح «${w.name}» خریداری شد (قابل استفاده برای ۳ سرقت؛ ریسک دستگیری ۱/۳).`
        : `Purchased ${w.name} (3 heist uses; 1/3 arrest risk).`,
    });
    await onRefresh();
  }

  return (
    <div className="nx-submodal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="nx-submodal-card is-wide" dir={fa ? 'rtl' : 'ltr'}>
        <div className="nx-submodal-head">
          <h3>🕶️ {fa ? 'بازار سیاه اسلحه (قیمت ۲۰۰٪ تا ۳۰۰٪ بالاتر)' : 'Black Market Weapons (200%–300% Price)'}</h3>
          <button type="button" className="nx-submodal-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <p className="nx-submodal-hint">
          {fa
            ? 'سلاح‌های بازار سیاه ریسک دستگیری در سرقت را به یک‌سوم کاهش می‌دهند. هر سلاح برای ۳ سرقت معتبر است.'
            : 'Black market weapons reduce heist arrest risk to 1/3. Each weapon lasts 3 heists.'}
        </p>
        <div className="nx-item-grid">
          {BLACK_MARKET_CATALOG.map((w) => (
            <article className="nx-item-card" key={w.key}>
              <div className="nx-item-top">
                <span className="nx-item-emoji">{w.icon}</span>
                <div>
                  <div className="nx-item-name">{w.name}</div>
                  <small>{w.kind === 'cold' ? (fa ? 'سلاح سرد' : 'Cold') : (fa ? 'سلاح گرم' : 'Firearm')}</small>
                </div>
              </div>
              <div className="nx-item-price">${formatMoney(w.price, fa)}</div>
              <button
                type="button"
                className="nx-bm-btn"
                disabled={busyKey === w.key}
                onClick={() => handleBuy(w)}
              >
                {busyKey === w.key ? '…' : (fa ? 'خرید از بازار سیاه' : 'Buy')}
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

function ShopManageView({ shopType, shopRef, storeCategory = null, title, subtitle, image, catalog, inventories, employees, fa, onRefresh, onNotice, hasDrivingLicense, showCarDealerTabs }) {
  const [subTab, setSubTab] = useState('showcase');
  const [qtyMap, setQtyMap] = useState({});
  const [priceEdits, setPriceEdits] = useState({});
  const [busyId, setBusyId] = useState('');
  const [centralCatalog, setCentralCatalog] = useState({ loading: false, error: '', items: [] });

  const useCentral = Boolean(
    shopRef && shopRef !== 'default' && isCentralCatalogStore(shopType, storeCategory),
  );
  const maxQty = useCentral ? 50 : 20;

  async function refreshCentralCatalog() {
    if (!useCentral) return;
    setCentralCatalog((prev) => ({ ...prev, loading: true, error: '' }));
    const res = await loadBusinessPurchaseCatalog(shopRef, fa);
    if (!res.ok) {
      setCentralCatalog({ loading: false, error: res.error || (fa ? 'خطا در دریافت لیست محصولات.' : 'Failed to load catalog.'), items: [] });
      return;
    }
    setCentralCatalog({ loading: false, error: '', items: res.data || [] });
  }

  useEffect(() => {
    let alive = true;
    if (!useCentral) {
      setCentralCatalog({ loading: false, error: '', items: [] });
      return () => { alive = false; };
    }
    setCentralCatalog((prev) => ({ ...prev, loading: true, error: '' }));
    loadBusinessPurchaseCatalog(shopRef, fa).then((res) => {
      if (!alive) return;
      if (!res.ok) {
        setCentralCatalog({ loading: false, error: res.error || (fa ? 'خطا در دریافت لیست محصولات.' : 'Failed to load catalog.'), items: [] });
        return;
      }
      setCentralCatalog({ loading: false, error: '', items: res.data || [] });
    });
    return () => { alive = false; };
  }, [useCentral, shopRef, fa, subTab]);

  const myItems = useMemo(
    () => (inventories || []).filter((i) => i.shop_type === shopType && (!shopRef || i.shop_ref === shopRef)),
    [inventories, shopType, shopRef],
  );

  const getQty = (key) => Math.max(1, Math.min(maxQty, qtyMap[key] || 1));
  const bumpQty = (key, delta) => {
    setQtyMap((prev) => ({ ...prev, [key]: Math.min(maxQty, Math.max(1, (prev[key] || 1) + delta)) }));
  };

  async function handleWholesaleBuy(item) {
    const qty = getQty(useCentral ? item.id : item.key);
    if (shopType === 'car_dealer' && !hasDrivingLicense) {
      onNotice({ type: 'error', text: fa ? 'برای خرید خودرو داشتن گواهینامه رانندگی معتبر الزامی است.' : 'Valid driving license required.' });
      return;
    }
    if (useCentral) {
      setBusyId(item.id);
      const res = await purchaseBusinessProduct({
        storeId: shopRef,
        productId: item.id,
        qty,
      }, fa);
      setBusyId('');
      if (!res.ok) {
        onNotice({ type: 'error', text: res.error });
        await refreshCentralCatalog();
        return;
      }
      const totalCost = res.data?.total_cost ?? (Number(item.price) * qty);
      setQtyMap((prev) => ({ ...prev, [item.id]: 1 }));
      onNotice({
        type: 'success',
        text: fa
          ? `${formatMoney(qty, true)} عدد «${res.data?.product_name || item.name}» با مبلغ $${formatMoney(totalCost, true)} خریداری و به ویترین اضافه شد.`
          : `Bought ${qty}x ${res.data?.product_name || item.name} for $${totalCost}.`,
      });
      await onRefresh();
      await refreshCentralCatalog();
      return;
    }

    setBusyId(item.key);
    const res = await buyWholesaleItem({
      shopType,
      shopRef: shopRef || 'default',
      itemKey: item.key,
      itemName: item.name,
      category: item.tier || item.kind || 'general',
      unitCost: item.price,
      qty,
    });
    if (res.ok && shopType === 'gun_shop' && item.kind) {
      await buyPlayerWeapon({
        key: item.key,
        name: item.name,
        kind: item.kind,
        source: 'gun_shop',
        price: item.price,
      });
    }
    setBusyId('');
    if (!res.ok) {
      onNotice({ type: 'error', text: res.error });
      return;
    }
    onNotice({
      type: 'success',
      text: fa
        ? `${formatMoney(qty, true)} عدد «${item.name}» خریداری و به ویترین اضافه شد.`
        : `Bought ${qty}x ${item.name}.`,
    });
    await onRefresh();
  }

  async function handleUpdatePrice(item) {
    const raw = Number(priceEdits[item.id] ?? item.sale_price);
    const maxP = Math.ceil(Number(item.purchase_price) * 1.2);
    if (raw < Number(item.purchase_price) || raw > maxP) {
      onNotice({
        type: 'error',
        text: fa
          ? `قیمت مجاز بین $${formatMoney(item.purchase_price, true)} تا $${formatMoney(maxP, true)} (حداکثر +۲۰٪) است.`
          : `Allowed range: $${item.purchase_price} – $${maxP}`,
      });
      return;
    }
    setBusyId(item.id);
    const res = await updateShowcasePrice(item.id, raw);
    setBusyId('');
    if (!res.ok) {
      onNotice({ type: 'error', text: res.error });
      return;
    }
    onNotice({ type: 'success', text: fa ? 'قیمت فروش با موفقیت به‌روزرسانی شد.' : 'Price updated.' });
    await onRefresh();
  }

  async function handleRemove(itemId) {
    setBusyId(itemId);
    const res = await removeShowcaseItem(itemId);
    setBusyId('');
    if (!res.ok) {
      onNotice({ type: 'error', text: res.error });
      return;
    }
    onNotice({ type: 'success', text: fa ? 'محصول از ویترین حذف شد.' : 'Item removed.' });
    await onRefresh();
  }

  async function handleEmp(empId, action) {
    setBusyId(empId);
    const res = await actOnStoreEmployee(empId, action);
    setBusyId('');
    if (!res.ok) {
      onNotice({ type: 'error', text: res.error });
      return;
    }
    onNotice({
      type: 'success',
      text: action === 'pay' ? (fa ? 'دستمزد کارمند پرداخت شد.' : 'Wage paid.') : (fa ? 'کارمند اخراج شد.' : 'Employee fired.'),
    });
    await onRefresh();
  }

  return (
    <>
      <div className="nx-owned-hero">
        <img src={image} alt={title} className="nx-owned-hero-img" />
        <div className="nx-owned-hero-info">
          <div className="nx-owned-hero-title">
            <h3>{title}</h3>
            {subtitle && <span className="nx-owned-badge">{subtitle}</span>}
          </div>
          <div className="nx-lvl-progress">
            <span>{fa ? `تعداد اقلام ویترین: ${formatMoney(myItems.length, true)}` : `Showcase items: ${myItems.length}`}</span>
            {showCarDealerTabs && !hasDrivingLicense && (
              <span className="nx-owned-badge is-warn">{fa ? 'نیاز به گواهینامه برای خرید' : 'License required'}</span>
            )}
          </div>
        </div>
      </div>

      <div className="nx-store-subtabs">
        {shopType === 'regular_store' && (
          <button type="button" className={subTab === 'employees' ? 'active' : ''} onClick={() => setSubTab('employees')}>
            {fa ? 'کارمندان' : 'Employees'}
          </button>
        )}
        <button type="button" className={subTab === 'showcase' ? 'active' : ''} onClick={() => setSubTab('showcase')}>
          {fa ? 'ویترین' : 'Showcase'}
        </button>
        <button type="button" className={subTab === 'buy' ? 'active' : ''} onClick={() => setSubTab('buy')}>
          {fa ? 'خرید' : 'Buy Stock'}
        </button>
      </div>

      {subTab === 'employees' && shopType === 'regular_store' && (
        <div className="nx-row-list">
          {(employees || []).length === 0 ? (
            <div className="nx-illegal-empty">{fa ? 'هنوز کارمندی برای این فروشگاه استخدام نشده است.' : 'No active employees yet.'}</div>
          ) : (
            employees.map((emp) => (
              <div className="nx-taxi-row" key={emp.id}>
                <div className="nx-taxi-row-meta">
                  <span className="nx-item-emoji">👤</span>
                  <div>
                    <b>{emp.employee_name}</b>
                    <span>{fa ? `استخدام: ${formatDateFa(emp.hired_at, true)} · دستمزد معوق: $${formatMoney(emp.unpaid_wage, true)}` : `Hired: ${formatDateFa(emp.hired_at, false)} · Unpaid: $${emp.unpaid_wage}`}</span>
                  </div>
                </div>
                <div className="nx-taxi-row-btns">
                  <button type="button" className="nx-mini-btn is-success" disabled={busyId === emp.id || emp.unpaid_wage <= 0} onClick={() => handleEmp(emp.id, 'pay')}>
                    {fa ? 'پرداخت' : 'Pay'}
                  </button>
                  <button type="button" className="nx-mini-btn is-danger" disabled={busyId === emp.id} onClick={() => handleEmp(emp.id, 'fire')}>
                    {fa ? 'اخراج' : 'Fire'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'showcase' && (
        myItems.length === 0 ? (
          <div className="nx-illegal-empty">
            {fa ? 'ویترین خالی است. از تب «خرید» کالا یا محصول تهیه کنید.' : 'Showcase is empty. Buy stock from the Buy tab.'}
          </div>
        ) : (
          <div className="nx-item-grid">
            {myItems.map((item) => {
              const maxPrice = Math.ceil(Number(item.purchase_price) * 1.2);
              const val = priceEdits[item.id] ?? item.sale_price;
              return (
                <article className="nx-item-card" key={item.id}>
                  <div className="nx-item-top">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.item_name} className="nx-item-thumb" loading="lazy" />
                    ) : (
                      <span className="nx-item-emoji">{shopType === 'car_dealer' ? '🚗' : shopType === 'gun_shop' ? '🔫' : '📦'}</span>
                    )}
                    <div>
                      <div className="nx-item-name">{item.item_name}</div>
                      <small>{fa ? `موجودی: ${formatMoney(item.stock_qty, true)}` : `Qty: ${item.stock_qty}`}</small>
                    </div>
                  </div>
                  <div className="nx-item-price">
                    {fa ? <>فروش: <bdi dir="ltr">${formatMoney(item.sale_price, true)}</bdi></> : `Sale: $${item.sale_price}`}
                  </div>
                  <small style={{ fontSize: 9.5, color: '#94a3b8' }}>
                    {fa ? <>خرید اولیه: <bdi dir="ltr">${formatMoney(item.purchase_price, true)}</bdi> · مجاز تا <bdi dir="ltr">${formatMoney(maxPrice, true)}</bdi></> : `Cost: $${item.purchase_price} · Max: $${maxPrice}`}
                  </small>
                  <input
                    type="number"
                    min={item.purchase_price}
                    max={maxPrice}
                    value={val}
                    onChange={(e) => setPriceEdits((p) => ({ ...p, [item.id]: e.target.value }))}
                  />
                  <div className="nx-mini-actions">
                    <button type="button" className="nx-mini-btn" disabled={busyId === item.id} onClick={() => handleUpdatePrice(item)}>
                      {fa ? 'تغییر قیمت' : 'Set Price'}
                    </button>
                    <button type="button" className="nx-mini-btn is-danger" disabled={busyId === item.id} onClick={() => handleRemove(item.id)}>
                      {fa ? 'حذف' : 'Remove'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {subTab === 'buy' && (
        useCentral ? (
          centralCatalog.loading ? (
            <div className="nx-illegal-empty">{fa ? 'در حال دریافت محصولات مرکزی…' : 'Loading central catalog…'}</div>
          ) : centralCatalog.error ? (
            <div className="nx-illegal-empty" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              <span>{centralCatalog.error}</span>
              <button type="button" className="nx-mini-btn" onClick={refreshCentralCatalog}>
                {fa ? 'تلاش مجدد' : 'Retry'}
              </button>
            </div>
          ) : centralCatalog.items.length === 0 ? (
            <div className="nx-illegal-empty">
              {fa
                ? 'در حال حاضر محصول فعالی برای این دسته‌بندی ثبت نشده است.'
                : 'No active products are currently published for this category.'}
            </div>
          ) : (
            <div className="nx-item-grid">
              {centralCatalog.items.map((item) => {
                const q = getQty(item.id);
                const unitPrice = Number(item.price || 0);
                const tier = item.metadata?.tier;
                const kind = item.metadata?.kind;
                return (
                  <article className="nx-item-card" key={item.id}>
                    <div className="nx-item-photo-wrap">
                      <img src={item.image_url} alt={item.name} className="nx-item-photo" loading="lazy" />
                    </div>
                    <div className="nx-item-name">{item.name}</div>
                    {tier && <small style={{ fontSize: 9.5, color: '#94a3b8' }}>{tier}</small>}
                    {kind && <small style={{ fontSize: 9.5, color: '#94a3b8' }}>{kind === 'cold' ? (fa ? 'سلاح سرد' : 'Cold') : (fa ? 'سلاح گرم' : 'Firearm')}</small>}
                    <div className="nx-item-price">
                      {fa ? `قیمت خرید: $${formatMoney(unitPrice, true)}` : `Unit: $${unitPrice}`}
                    </div>
                    <div className="nx-stepper">
                      <button type="button" onClick={() => bumpQty(item.id, -1)} aria-label="Decrease">−</button>
                      <span>{formatMoney(q, fa)}</span>
                      <button type="button" onClick={() => bumpQty(item.id, 1)} aria-label="Increase">+</button>
                    </div>
                    <div className="nx-item-total-row">
                      <span>{fa ? 'مبلغ کل:' : 'Total:'}</span>
                      <b>${formatMoney(unitPrice * q, fa)}</b>
                    </div>
                    <button
                      type="button"
                      className="nx-mini-btn"
                      disabled={busyId === item.id}
                      onClick={() => handleWholesaleBuy(item)}
                    >
                      {busyId === item.id ? '…' : (fa ? 'خرید موجودی' : 'Buy Stock')}
                    </button>
                  </article>
                );
              })}
            </div>
          )
        ) : (
          <div className="nx-item-grid">
            {catalog.map((item) => {
              const q = getQty(item.key);
              return (
                <article className="nx-item-card" key={item.key}>
                  <div className="nx-item-top">
                    <span className="nx-item-emoji">{item.icon}</span>
                    <div>
                      <div className="nx-item-name">{item.name}</div>
                      {item.tier && <small>{item.tier}</small>}
                      {item.kind && <small>{item.kind === 'cold' ? (fa ? 'سلاح سرد' : 'Cold') : (fa ? 'سلاح گرم' : 'Firearm')}</small>}
                    </div>
                  </div>
                  <div className="nx-item-price">${formatMoney(item.price, fa)}</div>
                  <div className="nx-stepper">
                    <button type="button" onClick={() => bumpQty(item.key, -1)} aria-label="Decrease">−</button>
                    <span>{formatMoney(q, fa)}</span>
                    <button type="button" onClick={() => bumpQty(item.key, 1)} aria-label="Increase">+</button>
                  </div>
                  <button
                    type="button"
                    className="nx-mini-btn"
                    disabled={busyId === item.key}
                    onClick={() => handleWholesaleBuy(item)}
                  >
                    {busyId === item.key ? '…' : (fa ? `خرید ($${formatMoney(item.price * q, true)})` : `Buy ($${item.price * q})`)}
                  </button>
                </article>
              );
            })}
          </div>
        )
      )}
    </>
  );
}

function TaxiCompanyView({ company, fleet, ownedVehicles, fa, onRefresh, onNotice, tick }) {
  const [selectedCarId, setSelectedCarId] = useState('');
  const [busyId, setBusyId] = useState('');
  const [sellConfirm, setSellConfirm] = useState(null);

  const fleetIds = new Set((fleet || []).map((f) => f.vehicle_id));
  const addableCars = (ownedVehicles || []).filter((v) => !fleetIds.has(v.id));

  const totalEarned = (fleet || []).reduce((s, r) => s + Number(r.total_earnings || 0), 0);
  const dailyTotal = (fleet || []).filter((r) => r.is_active && r.status === 'active').reduce((s, r) => s + Number(r.daily_income || 0), 0);
  const withdrawable = (fleet || []).reduce((s, r) => {
    const hrs = r.is_active && r.status === 'active'
      ? Math.max(0, (Date.now() - new Date(r.last_accrual_at || r.joined_at).getTime()) / 3600000)
      : 0;
    return s + Number(r.pending_earnings || 0) + Math.floor((Number(r.daily_income || 0) * hrs) / 24);
  }, 0);

  async function handleAddCar() {
    if (!selectedCarId) return;
    setBusyId('add');
    const res = await addTaxiManagedVehicle(selectedCarId);
    setBusyId('');
    if (!res.ok) { onNotice({ type: 'error', text: res.error }); return; }
    setSelectedCarId('');
    onNotice({ type: 'success', text: fa ? 'خودرو به ناوگان تاکسیرانی اضافه شد.' : 'Vehicle added to fleet.' });
    await onRefresh();
  }

  async function handleWithdraw() {
    setBusyId('withdraw');
    const res = await withdrawTaxiEarnings();
    setBusyId('');
    if (!res.ok) { onNotice({ type: 'error', text: res.error }); return; }
    onNotice({
      type: 'success',
      text: Number(res.data?.withdrawn || 0) > 0
        ? (fa ? `مبلغ $${formatMoney(res.data.withdrawn, true)} به حساب شما واریز شد.` : `Withdrew $${res.data.withdrawn}.`)
        : (fa ? 'درآمد قابل برداشتی در حال حاضر وجود ندارد.' : 'No earnings ready yet.'),
    });
    await onRefresh();
  }

  async function handlePayAll() {
    setBusyId('payall');
    const res = await payTaxiService(null, true);
    setBusyId('');
    if (!res.ok) { onNotice({ type: 'error', text: res.error }); return; }
    onNotice({
      type: 'success',
      text: Number(res.data?.paid || 0) > 0
        ? (fa ? `هزینه سرویس تمام خودروها ($${formatMoney(res.data.paid, true)}) پرداخت شد.` : `Paid $${res.data.paid}.`)
        : (fa ? 'خودرویی نیازمند پرداخت سرویس نیست.' : 'No service payments due.'),
    });
    await onRefresh();
  }

  async function handlePayOne(row) {
    setBusyId(row.id);
    const res = await payTaxiService(row.id, false);
    setBusyId('');
    if (!res.ok) { onNotice({ type: 'error', text: res.error }); return; }
    onNotice({ type: 'success', text: fa ? 'هزینه سرویس / تعمیر پرداخت شد.' : 'Service paid.' });
    await onRefresh();
  }

  async function handleToggle(row) {
    setBusyId(row.id);
    const res = await toggleTaxiVehicle(row.id, !row.is_active);
    setBusyId('');
    if (!res.ok) { onNotice({ type: 'error', text: res.error }); return; }
    await onRefresh();
  }

  async function handleSellConfirmed() {
    if (!sellConfirm) return;
    setBusyId(sellConfirm.id);
    const res = await sellTaxiVehicle(sellConfirm.id);
    setBusyId('');
    setSellConfirm(null);
    if (!res.ok) { onNotice({ type: 'error', text: res.error }); return; }
    onNotice({
      type: 'success',
      text: fa ? `خودرو به قیمت نصف ($${formatMoney(res.data?.payout || 0, true)}) فروخته شد.` : `Sold for $${res.data?.payout || 0}.`,
    });
    await onRefresh();
  }

  void tick;

  return (
    <>
      <div className="nx-owned-hero">
        <img src="/management/job-taxi.jpg" alt="تاکسیرانی" className="nx-owned-hero-img" />
        <div className="nx-owned-hero-info">
          <div className="nx-owned-hero-title">
            <h3>{company?.company_name || (fa ? 'شرکت تاکسیرانی' : 'Taxi Company')}</h3>
            <span className="nx-owned-badge">{fa ? `${formatMoney(fleet.length, true)} خودرو` : `${fleet.length} cars`}</span>
          </div>
          <div className="nx-owned-actions-row" style={{ marginTop: 5 }}>
            <button type="button" className="nx-mini-btn is-success" disabled={busyId === 'withdraw'} onClick={handleWithdraw}>
              {fa ? `برداشت ($${formatMoney(withdrawable, true)})` : `Withdraw ($${withdrawable})`}
            </button>
            <button type="button" className="nx-mini-btn" disabled={busyId === 'payall'} onClick={handlePayAll}>
              {fa ? 'پرداخت تمام هزینه‌های سرویس' : 'Pay All Services'}
            </button>
          </div>
        </div>
      </div>

      <div className="nx-taxi-kpis">
        <div className="nx-taxi-kpi">
          <small>{fa ? 'درآمد کل' : 'Total Earned'}</small>
          <b>${formatMoney(totalEarned, fa)}</b>
        </div>
        <div className="nx-taxi-kpi">
          <small>{fa ? 'درآمد روزانه (۱۰٪/روز)' : 'Daily Income'}</small>
          <b>${formatMoney(dailyTotal, fa)}</b>
        </div>
        <div className="nx-taxi-kpi">
          <small>{fa ? 'قابل برداشت' : 'Withdrawable'}</small>
          <b>${formatMoney(withdrawable, fa)}</b>
        </div>
      </div>

      <div className="nx-add-car-bar">
        <select value={selectedCarId} onChange={(e) => setSelectedCarId(e.target.value)}>
          <option value="">{fa ? '— انتخاب خودروی خریداری‌شده برای افزودن —' : '— Select owned car —'}</option>
          {addableCars.map((v) => (
            <option key={v.id} value={v.id}>
              {v.make_model || 'Vehicle'} · ${formatMoney(v.base_price || 10000, fa)}
            </option>
          ))}
        </select>
        <button type="button" className="nx-task-btn" disabled={!selectedCarId || busyId === 'add'} onClick={handleAddCar}>
          {fa ? 'افزودن خودرو' : 'Add Car'}
        </button>
      </div>

      <div className="nx-row-list">
        {fleet.length === 0 ? (
          <div className="nx-illegal-empty">
            {fa ? 'هنوز خودرویی به ناوگان تاکسیرانی اضافه نکرده‌اید.' : 'No cars in your taxi fleet yet.'}
          </div>
        ) : (
          fleet.map((row) => {
            const hrsSincePaid = (Date.now() - new Date(row.last_service_paid_at).getTime()) / 3600000;
            const isBroken = row.status === 'broken' || hrsSincePaid >= 148;
            const isRepairing = row.status === 'repairing' && row.repair_ready_at && new Date(row.repair_ready_at).getTime() > Date.now();
            const serviceDue = hrsSincePaid >= 72;
            const nextServiceIso = new Date(new Date(row.last_service_paid_at).getTime() + 72 * 3600000).toISOString();
            const serviceCountdown = formatRemainingCountdown(nextServiceIso);
            const repairCountdown = isRepairing ? formatRemainingCountdown(row.repair_ready_at) : '';
            const serviceLabel = isBroken
              ? (fa ? `تعمیر اضطراری ($${formatMoney(row.service_cost * 2, true)})` : `Repair ($${row.service_cost * 2})`)
              : isRepairing
                ? (fa ? `در حال تعمیر ${repairCountdown}` : `Repairing ${repairCountdown}`)
                : serviceDue
                  ? (fa ? `پرداخت سرویس ($${formatMoney(row.service_cost, true)})` : `Pay ($${row.service_cost})`)
                  : (fa ? `سرویس بعدی ${serviceCountdown}` : `Next ${serviceCountdown}`);

            return (
              <div className={`nx-taxi-row ${isBroken ? 'is-broken' : ''}`} key={row.id}>
                <div className="nx-taxi-row-meta">
                  <span className="nx-item-emoji">🚕</span>
                  <div>
                    <b>{row.vehicle_name}</b>
                    <span>
                      {fa
                        ? `عضویت: ${formatDateFa(row.joined_at, true)} · درآمد روزانه: $${formatMoney(row.daily_income, true)} · سرویس: $${formatMoney(row.service_cost, true)}`
                        : `Joined: ${formatDateFa(row.joined_at, false)} · Daily: $${row.daily_income}`}
                    </span>
                  </div>
                </div>
                <div className="nx-taxi-row-btns">
                  <button
                    type="button"
                    className={`nx-service-btn ${isBroken ? 'is-broken' : ''}`}
                    disabled={busyId === row.id || isRepairing || (!serviceDue && !isBroken)}
                    onClick={() => handlePayOne(row)}
                  >
                    {serviceLabel}
                  </button>
                  <button
                    type="button"
                    className="nx-mini-btn"
                    disabled={busyId === row.id || isBroken || isRepairing}
                    onClick={() => handleToggle(row)}
                  >
                    {row.is_active ? (fa ? 'غیرفعال کردن' : 'Pause') : (fa ? 'فعال کردن' : 'Resume')}
                  </button>
                  <button
                    type="button"
                    className="nx-mini-btn is-danger"
                    disabled={busyId === row.id}
                    onClick={() => setSellConfirm(row)}
                  >
                    {fa ? 'فروش خودرو' : 'Sell'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {sellConfirm && (
        <div className="nx-submodal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setSellConfirm(null); }}>
          <div className="nx-submodal-card" dir={fa ? 'rtl' : 'ltr'}>
            <div className="nx-submodal-head">
              <h3>⚠ {fa ? 'تأیید فروش خودرو به قیمت نصف' : 'Confirm 50% Sale'}</h3>
              <button type="button" className="nx-submodal-close" onClick={() => setSellConfirm(null)}>×</button>
            </div>
            <p className="nx-submodal-hint">
              {fa
                ? `آیا از فروش «${sellConfirm.vehicle_name}» مطمئن هستید؟ خودرو به قیمت نصف ارزش یعنی $${formatMoney(Math.round(sellConfirm.vehicle_price * 0.5), true)} فروخته می‌شود.`
                : `Sell ${sellConfirm.vehicle_name} for 50% ($${Math.round(sellConfirm.vehicle_price * 0.5)})?`}
            </p>
            <div className="nx-mini-actions">
              <button type="button" className="nx-mini-btn is-danger" disabled={busyId === sellConfirm.id} onClick={handleSellConfirmed}>
                {fa ? 'بله، فروش به قیمت نصف' : 'Confirm Sell'}
              </button>
              <button type="button" className="nx-mini-btn" onClick={() => setSellConfirm(null)}>
                {fa ? 'انصراف' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function OwnedJobView({
  job,
  bundle,
  fa = true,
  onRefresh,
  onOpenMobileBank,
  onOpenRealtor,
}) {
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [bmOpen, setBmOpen] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setNotice(null);
  }, [job?.id]);

  if (!job) return null;

  if (job.kind === 'car_dealer') {
    return (
      <div className="nx-owned-wrap">
        {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}
        <ShopManageView
          shopType="car_dealer"
          shopRef={job.store?.id || 'default'}
          storeCategory="car_dealer"
          title={job.store?.store_name || (fa ? 'نمایشگاه خودرو' : 'Car Dealership')}
          subtitle={fa ? 'سوپر لاکچری · لاکچری · مناسب · اقتصادی' : 'Dealership'}
          image="/management/job-cardealer.jpg"
          catalog={CAR_DEALER_CATALOG}
          inventories={bundle?.inventories || []}
          employees={[]}
          fa={fa}
          hasDrivingLicense={Boolean(bundle?.hasDrivingLicense)}
          showCarDealerTabs
          onRefresh={onRefresh}
          onNotice={setNotice}
        />
      </div>
    );
  }

  if (job.kind === 'realtor') {
    return (
      <div className="nx-owned-wrap">
        <div className="nx-owned-hero">
          <img src="/management/job-realtor.jpg" alt="مشاور املاک" className="nx-owned-hero-img" />
          <div className="nx-owned-hero-info">
            <div className="nx-owned-hero-title">
              <h3>{fa ? 'دفتر مشاور املاک' : 'Real Estate Office'}</h3>
              <span className="nx-owned-badge">{fa ? 'فعال' : 'Active'}</span>
            </div>
            <p className="nx-submodal-hint" style={{ marginTop: 4 }}>
              {fa ? 'برای مدیریت آگهی‌های فروش، آمار معاملات و بازار املاک روی دکمه زیر کلیک کنید.' : 'Open the Realtor tab to manage listings and ratings.'}
            </p>
          </div>
        </div>
        <button type="button" className="nx-task-btn" style={{ alignSelf: 'flex-start' }} onClick={onOpenRealtor}>
          {fa ? 'ورود به داشبورد مشاور املاک' : 'Open Realtor Dashboard'}
        </button>
      </div>
    );
  }

  if (job.kind === 'regular_store') {
    const cat = job.store?.category || 'grocery';
    const catCatalog = STORE_WHOLESALE_CATALOG[cat] || STORE_WHOLESALE_CATALOG.grocery;
    return (
      <div className="nx-owned-wrap">
        {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}
        <ShopManageView
          shopType="regular_store"
          shopRef={job.store?.id || 'default'}
          storeCategory={cat}
          title={job.store?.store_name || (fa ? 'فروشگاه' : 'Store')}
          subtitle={STORE_CATEGORY_LABELS[cat] || cat}
          image="/management/job-store.jpg"
          catalog={catCatalog}
          inventories={bundle?.inventories || []}
          employees={bundle?.employees || []}
          fa={fa}
          hasDrivingLicense={Boolean(bundle?.hasDrivingLicense)}
          onRefresh={onRefresh}
          onNotice={setNotice}
        />
      </div>
    );
  }

  if (job.kind === 'gun_shop') {
    return (
      <div className="nx-owned-wrap">
        {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}
        <ShopManageView
          shopType="gun_shop"
          shopRef={job.store?.id || 'default'}
          storeCategory="gun_shop"
          title={job.store?.store_name || (fa ? 'گان شاپ' : 'Gun Shop')}
          subtitle={fa ? 'سلاح گرم و سرد' : 'Weapons'}
          image="/management/job-gunshop.jpg"
          catalog={GUN_SHOP_CATALOG}
          inventories={bundle?.inventories || []}
          employees={[]}
          fa={fa}
          hasDrivingLicense={Boolean(bundle?.hasDrivingLicense)}
          onRefresh={onRefresh}
          onNotice={setNotice}
        />
      </div>
    );
  }

  if (job.kind === 'taxi') {
    return (
      <div className="nx-owned-wrap">
        {notice && <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}
        <TaxiCompanyView
          company={job.company}
          fleet={bundle?.taxiFleet || []}
          ownedVehicles={bundle?.ownedVehicles || []}
          fa={fa}
          onRefresh={onRefresh}
          onNotice={setNotice}
          tick={tick}
        />
      </div>
    );
  }

  // Government & Illegal Job Task Panels
  const meta = OWNED_JOB_META[job.key];
  if (!meta) return null;

  const state = bundle?.taskStates?.[job.key] || {};
  const level = Math.min(3, Math.max(1, Number(state.level || job.rank || 1)));
  const xp = Number(state.xp || 0);
  const xpProgress = getOwnedJobXpProgress(level, xp);
  const countdown = formatRemainingCountdown(state.next_task_at);
  const closedNow = Boolean(meta.closedAtNight && bundle?.isNight);
  const availableTasks = meta.tasks.filter((t) => !t.minLevel || t.minLevel <= level);
  const seed = Number(state.tasks_completed || 0);
  const currentTask = availableTasks[seed % Math.max(1, availableTasks.length)] || meta.tasks[0];
  const weapons = bundle?.weapons || [];
  const activeHeists = bundle?.activeGroupHeists || [];
  void tick;

  async function handleRunTask() {
    if (!currentTask || busy || countdown || closedNow) return;
    setBusy(true);
    setNotice(null);
    const res = await runOwnedJobTask({
      jobKey: job.key,
      taskKey: currentTask.key,
      reward: currentTask.reward,
      risk: currentTask.risk || 0,
    });
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.error });
      return;
    }
    if (res.data?.arrested) {
      setNotice({
        type: 'error',
        text: fa
          ? `توسط پلیس دستگیر شدید! (ریسک اعمال‌شده: ${res.data.risk_applied}٪). تا ۳۰ روز امکان استخدام دولتی ندارید.`
          : `Arrested! Risk: ${res.data.risk_applied}%.`,
      });
    } else {
      setNotice({
        type: 'success',
        text: fa
          ? `تسک انجام شد! پاداش $${formatMoney(res.data?.reward || currentTask.reward, true)} واریز شد. تسک بعدی پس از ${meta.cooldownHours} ساعت باز می‌شود.`
          : `Task done! +$${res.data?.reward || currentTask.reward}.`,
      });
    }
    await onRefresh();
  }

  async function handleStartGroupHeist() {
    setBusy(true);
    setNotice(null);
    const res = await startGroupBankHeist();
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.error });
      return;
    }
    setNotice({
      type: 'success',
      text: fa ? 'پیشنهاد سرقت گروهی از بانک در چت فمیلی ارسال شد!' : 'Group bank heist invite sent to family chat!',
    });
    await onRefresh();
  }

  async function handleJoinHeist(heistId) {
    setBusy(true);
    setNotice(null);
    const res = await joinGroupBankHeist(heistId);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    if (res.data?.status === 'recruiting') {
      setNotice({ type: 'success', text: fa ? `به سرقت پیوستید (${res.data.count}/۳ نفر).` : `Joined (${res.data.count}/3).` });
    } else if (res.data?.arrested) {
      setNotice({ type: 'error', text: fa ? 'سرقت گروهی لو رفت و اعضا دستگیر شدند!' : 'Heist failed — arrested!' });
    } else {
      setNotice({ type: 'success', text: fa ? `سرقت گروهی موفق بود! پاداش $${formatMoney(res.data.reward, true)} واریز شد.` : `Heist success! +$${res.data.reward}` });
    }
    await onRefresh();
  }

  return (
    <div className="nx-owned-wrap">
      <div className="nx-owned-hero">
        <img src={meta.image} alt={meta.titleFa} className="nx-owned-hero-img" />
        <div className="nx-owned-hero-info">
          <div className="nx-owned-hero-title">
            <h3>{meta.titleFa}</h3>
            <span className="nx-owned-badge">{fa ? `لول ${formatMoney(level, true)} از ۳` : `Level ${level}/3`}</span>
            <span className="nx-owned-badge">{fa ? `کول‌داون: ${formatMoney(meta.cooldownHours, true)} ساعت` : `${meta.cooldownHours}h CD`}</span>
            {job.key === 'arms_dealer' && bundle?.familyTaxiSynergy && (
              <span className="nx-owned-badge is-synergy">
                {fa ? 'سینرژی فمیلی تاکسیرانی: -۱۰٪ ریسک دستگیری' : 'Taxi Family Synergy: -10% Risk'}
              </span>
            )}
          </div>
          <div className="nx-lvl-progress">
            <span>XP {formatMoney(xp, fa)} / {formatMoney(xpProgress.maxXp, fa)}</span>
            <div className="nx-lvl-bar"><i style={{ width: `${xpProgress.percent}%` }} /></div>
            <span>{level === 3 && xp >= 800 ? 'MAX' : `${xpProgress.percent}%`}</span>
          </div>
        </div>
      </div>

      {closedNow && (
        <div className="nx-night-closed-banner">
          <span>🌙 {fa ? 'بانک و شهرداری در ساعات شب تعطیل هستند. برای انتقال وجه از همراه بانک استفاده کنید.' : 'Closed at night. Use Mobile Banking for transfers.'}</span>
          <button type="button" onClick={onOpenMobileBank}>
            📱 {fa ? 'همراه بانک' : 'Mobile Bank'}
          </button>
        </div>
      )}

      {job.key === 'bank' && !closedNow && (
        <div className="nx-owned-actions-row">
          <button type="button" className="nx-quick-bank-btn" onClick={onOpenMobileBank}>
            📱 {fa ? 'همراه بانک (انتقال ۲۴ ساعته)' : 'Mobile Banking'}
          </button>
        </div>
      )}

      {/* Level cards: current unlocked, future levels BLURRED with Lock */}
      <div className="nx-levels-grid">
        {meta.levels.map((lv) => {
          const locked = lv.level > level;
          const isCurrent = lv.level === level;
          return (
            <div className={`nx-lvl-card ${locked ? 'is-locked' : ''} ${isCurrent ? 'is-current' : ''}`} key={lv.level}>
              <div className="nx-lvl-card-inner">
                <h4>{fa ? `لول ${formatMoney(lv.level, true)} · ${lv.title}` : `LVL ${lv.level} · ${lv.title}`}</h4>
                <p>{lv.detail}</p>
              </div>
              {locked && (
                <div className="nx-lvl-lock-overlay">
                  <span aria-hidden="true">🔒</span>
                  <small>{fa ? `قفل · لول ${formatMoney(lv.level, true)}` : `Locked · LVL ${lv.level}`}</small>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Weapon status strip for illegal jobs */}
      {job.kind === 'illegal' && (
        <div className="nx-weapon-strip">
          <span style={{ color: '#94a3b8' }}>{fa ? 'سلاح‌های فعال (هر سلاح برای ۳ سرقت):' : 'Active weapons (3 uses each):'}</span>
          {weapons.length === 0 ? (
            <span className="nx-owned-badge is-warn">{fa ? 'سلاحی ندارید' : 'No weapon'}</span>
          ) : (
            weapons.map((w) => (
              <span key={w.id} className={`nx-weapon-chip ${w.source === 'black_market' ? 'is-bm' : ''}`}>
                {w.weapon_name} ({formatMoney(w.uses_remaining, fa)}/۳)
              </span>
            ))
          )}
        </div>
      )}

      {/* Active random task card */}
      <div className="nx-task-card">
        <div className="nx-task-copy">
          <h4>{currentTask.title}</h4>
          <small>
            {fa
              ? `پاداش: ${formatMoney(currentTask.reward, true)} · ${formatMoney(xpProgress.taskXp, true)} XP${currentTask.risk ? ` · ریسک پایه: ${formatMoney(currentTask.risk, true)}٪` : ''}`
              : `Reward: ${currentTask.reward} · +${xpProgress.taskXp} XP${currentTask.risk ? ` · Risk: ${currentTask.risk}%` : ''}`}
          </small>
        </div>
        <button
          type="button"
          className="nx-task-btn"
          disabled={busy || Boolean(countdown) || closedNow}
          onClick={handleRunTask}
        >
          {closedNow
            ? (fa ? 'تعطیل (شب)' : 'Closed')
            : countdown
              ? `⏳ ${countdown}`
              : busy
                ? '…'
                : (fa ? 'انجام تسک' : 'Do Task')}
        </button>
      </div>

      {/* Thief bank heist group button & invites */}
      {job.key === 'thief' && level >= 3 && (
        <div className="nx-owned-actions-row">
          <button type="button" className="nx-heist-btn" disabled={busy} onClick={handleStartGroupHeist}>
            🚨 {fa ? 'سرقت گروهی از بانک (ارسال در چت فمیلی)' : 'Start Group Bank Heist'}
          </button>
        </div>
      )}

      {job.key === 'thief' && activeHeists.length > 0 && (
        <div className="nx-row-list">
          {activeHeists.map((h) => {
            const count = Array.isArray(h.participants) ? h.participants.length : 1;
            return (
              <div className="nx-taxi-row" key={h.id}>
                <span style={{ fontSize: 11 }}>🚨 {fa ? `دعوت فعال سرقت گروهی (${formatMoney(count, true)}/۳ سارق)` : `Group Heist (${count}/3)`}</span>
                <button type="button" className="nx-heist-btn" disabled={busy} onClick={() => handleJoinHeist(h.id)}>
                  {fa ? 'قبول و پیوستن' : 'Accept & Join'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Arms dealer Black Market button */}
      {job.key === 'arms_dealer' && (
        <div className="nx-owned-actions-row">
          <button type="button" className="nx-bm-btn" onClick={() => setBmOpen(true)}>
            🕶️ {fa ? 'خرید اسلحه از بازار سیاه' : 'Buy from Black Market'}
          </button>
        </div>
      )}

      {notice && (
        <div className={`nx-job-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
          {notice.text}
        </div>
      )}

      <BlackMarketModal
        open={bmOpen}
        onClose={() => setBmOpen(false)}
        fa={fa}
        onRefresh={onRefresh}
        onNotice={setNotice}
      />
    </div>
  );
}
