import { useEffect, useState } from 'react';
import { formatMoney } from '../services/playerData.js';
import {
  buyCarDealerShowcaseCar,
  loadBusinessPurchaseCatalog,
  loadCarDealerShowcase,
  purchaseBusinessProduct,
  updateCarDealerShowcasePrice,
} from '../services/productCatalogData.js';

export default function CarDealerShowroom({ store, fa = true, onRefreshParent }) {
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
    setTab('catalog');
    setCatalogLoading(true);
    setNotice(null);
    const res = await loadBusinessPurchaseCatalog(store.id, fa);
    setCatalogLoading(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); setCatalog([]); return; }
    setCatalog(res.data);
  }

  async function buyStock(product) {
    if (!isOwner || busyId) return;
    setBusyId(product.id);
    setNotice(null);
    const res = await purchaseBusinessProduct({ storeId: store.id, productId: product.id, qty: 1 }, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: fa ? 'خودرو خریداری و به ویترین نمایشگاه اضافه شد.' : 'Vehicle purchased and added to the showroom.' });
    await Promise.all([refreshShowcase(), onRefreshParent?.()]);
  }

  async function buyShowcaseCar(item) {
    if (isOwner || busyId) return;
    setBusyId(item.id);
    setNotice(null);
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
              <div className="nx-car-dealer-card-copy">
                <b>{carLabel(product)}</b>
                <small>{fa ? 'قیمت خرید عمده' : 'Wholesale price'}</small>
                <strong>{'$'}{formatMoney(product.price, fa)}</strong>
              </div>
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
                <strong>{'$'}{formatMoney(item.sale_price, fa)}</strong>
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
