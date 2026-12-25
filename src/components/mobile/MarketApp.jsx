import { useCallback, useEffect, useState } from 'react';
import { formatMoney } from '../../services/playerData.js';
import {
  buyMarketListingNow,
  cancelMarketListing,
  createMarketListing,
  formatRelativeFa,
  loadMarketListings,
  loadMyMarketOffers,
  respondMarketOffer,
  submitMarketOffer,
} from '../../services/mobileData.js';

export default function MarketApp({
  fa = true,
  ownedProperties = [],
  ownedVehicles = [],
  onBackHome,
  onOpenProfile,
  onMessageSeller,
  onRefreshGame,
}) {
  const [tab, setTab] = useState('vehicle'); // vehicle | property | post
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [listings, setListings] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState('');

  // Offer inline input
  const [offerTargetId, setOfferTargetId] = useState('');
  const [offerPrice, setOfferPrice] = useState('');

  // Create listing form
  const [postType, setPostType] = useState('vehicle');
  const [postAssetId, setPostAssetId] = useState('');
  const [postPrice, setPostPrice] = useState('');
  const [postDesc, setPostDesc] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    if (tab === 'post') {
      const oRes = await loadMyMarketOffers(fa);
      setLoading(false);
      if (oRes.ok) setOffers(oRes.data);
      else setNotice({ type: 'warn', text: oRes.error });
      return;
    }
    const res = await loadMarketListings({
      assetType: tab,
      search,
      maxPrice: maxPrice ? Number(maxPrice) : null,
    }, fa);
    setLoading(false);
    if (!res.ok) {
      setNotice({ type: 'warn', text: res.error });
      setListings([]);
      return;
    }
    setListings(res.data);
  }, [tab, search, maxPrice, fa]);

  useEffect(() => { refresh(); }, [refresh]);

  async function handleBuyNow(l) {
    setBusyId(l.id);
    setNotice(null);
    const res = await buyMarketListingNow(l.id, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: fa ? `«${l.title}» با موفقیت خریداری و به دارایی‌های شما اضافه شد.` : 'Purchased!' });
    await refresh();
    onRefreshGame?.();
  }

  async function handleSubmitOffer(e, l) {
    e.preventDefault();
    if (!offerPrice || Number(offerPrice) <= 0) return;
    setBusyId(l.id);
    setNotice(null);
    const res = await submitMarketOffer(l.id, Number(offerPrice), '', fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: fa ? 'پیشنهاد خرید برای فروشنده ارسال شد.' : 'Offer sent.' });
    setOfferTargetId('');
    setOfferPrice('');
  }

  async function handleCancelListing(l) {
    setBusyId(l.id);
    const res = await cancelMarketListing(l.id, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: fa ? 'آگهی لغو شد.' : 'Listing cancelled.' });
    await refresh();
  }

  async function handleCreateListing(e) {
    e.preventDefault();
    if (!postAssetId || !postPrice || Number(postPrice) <= 0) return;
    setBusyId('post');
    setNotice(null);
    const res = await createMarketListing({
      assetType: postType,
      assetId: postAssetId,
      price: Number(postPrice),
      description: postDesc.trim(),
    }, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: fa ? 'آگهی شما با موفقیت در Nexora Market ثبت شد.' : 'Listing published.' });
    setPostAssetId('');
    setPostPrice('');
    setPostDesc('');
    setTab(postType);
  }

  async function handleRespondOffer(offer, accept) {
    setBusyId(offer.id);
    setNotice(null);
    const res = await respondMarketOffer(offer.id, accept, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: accept ? (fa ? 'پیشنهاد پذیرفته شد و مالکیت منتقل گردید.' : 'Offer accepted.') : (fa ? 'پیشنهاد رد شد.' : 'Offer rejected.') });
    await refresh();
    if (accept) onRefreshGame?.();
  }

  const assetChoices = postType === 'vehicle'
    ? ownedVehicles.filter((v) => v.status !== 'sold')
    : ownedProperties;

  return (
    <>
      <header className="nxm-app-head">
        <button type="button" className="nxm-back-btn" onClick={onBackHome}>
          ‹ {fa ? 'خانه' : 'Home'}
        </button>
        <h2>{fa ? 'آگهی‌ها' : 'Nexora Market'}</h2>
        <span className="nxm-app-head-icon" aria-hidden="true">🏷️</span>
      </header>
      <div className="nxm-app-body">
        <div className="nxm-seg">
          <button type="button" className={tab === 'vehicle' ? 'active' : ''} onClick={() => { setTab('vehicle'); setNotice(null); }}>
            🚗 {fa ? 'خودرو' : 'Vehicles'}
          </button>
          <button type="button" className={tab === 'property' ? 'active' : ''} onClick={() => { setTab('property'); setNotice(null); }}>
            🏠 {fa ? 'املاک' : 'Properties'}
          </button>
          <button type="button" className={tab === 'post' ? 'active' : ''} onClick={() => { setTab('post'); setNotice(null); }}>
            + {fa ? 'ثبت / پیشنهاد' : 'Post'}
          </button>
        </div>

        {notice && <div className={`nxm-notice is-${notice.type}`}>{notice.text}</div>}

        {tab !== 'post' ? (
          <>
            <div style={{ display: 'flex', gap: 5 }}>
              <input
                type="search"
                className="nxm-input"
                placeholder={fa ? 'جستجو…' : 'Search…'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <input
                type="number"
                className="nxm-input"
                style={{ width: 92 }}
                placeholder={fa ? 'حداکثر $' : 'Max $'}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>

            {loading ? (
              <div className="nxm-empty">{fa ? 'در حال دریافت آگهی‌ها…' : 'Loading listings…'}</div>
            ) : listings.length === 0 ? (
              <div className="nxm-empty">{fa ? 'آگهی فعالی در این دسته ثبت نشده است.' : 'No active listings.'}</div>
            ) : (
              listings.map((l) => {
                const m = l.meta || {};
                return (
                  <article key={l.id} className="nxm-listing-card">
                    <div className="nxm-listing-top">
                      <img src={m.image || (l.asset_type === 'vehicle' ? '/management/card-parking.jpg' : '/management/card-real-estate.jpg')} alt={l.title} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ fontSize: 10.8, color: '#f8fafc', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {l.title}
                        </b>
                        <small style={{ fontSize: 8.8, color: '#94a3b8', display: 'block' }}>
                          {l.asset_type === 'vehicle'
                            ? `پلاک: ${m.plate || '—'} · سلامت: ${m.condition_percent ?? 100}%`
                            : `${m.neighborhood || 'شهر'} · طبقه ${m.floor_number ?? '—'} · واحد ${m.unit_number ?? '—'}`}
                        </small>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                          <span style={{ fontSize: 10.5, fontWeight: 900, color: '#4ade80' }} dir="ltr">
                            ${formatMoney(l.asking_price, false)}
                          </span>
                          <button
                            type="button"
                            style={{ border: 0, background: 'transparent', color: '#7dd3fc', fontSize: 8.8, fontWeight: 700, padding: 0, cursor: 'pointer' }}
                            onClick={() => onOpenProfile?.(l.seller_id)}
                          >
                            {l.seller_username} (L{l.seller_level})
                          </button>
                        </div>
                      </div>
                    </div>
                    {l.description && <div style={{ fontSize: 9, color: '#cbd5e1' }}>{l.description}</div>}
                    <small style={{ fontSize: 8, color: '#64748b' }}>{formatRelativeFa(l.created_at, fa)}</small>

                    {l.is_mine ? (
                      <button type="button" className="nxm-btn is-sm is-red" disabled={busyId === l.id} onClick={() => handleCancelListing(l)}>
                        {fa ? 'حذف / لغو آگهی' : 'Cancel Listing'}
                      </button>
                    ) : (
                      <>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button type="button" className="nxm-btn is-sm is-green" style={{ flex: 1 }} disabled={busyId === l.id} onClick={() => handleBuyNow(l)}>
                            {busyId === l.id ? '…' : (fa ? 'خرید فوری' : 'Buy Now')}
                          </button>
                          <button type="button" className="nxm-btn is-sm" onClick={() => setOfferTargetId(offerTargetId === l.id ? '' : l.id)}>
                            {fa ? 'پیشنهاد' : 'Offer'}
                          </button>
                          <button type="button" className="nxm-btn is-sm is-ghost" onClick={() => onMessageSeller?.({ user_id: l.seller_id, display_name: l.seller_username, username: l.seller_username })}>
                            💬
                          </button>
                        </div>
                        {offerTargetId === l.id && (
                          <form onSubmit={(e) => handleSubmitOffer(e, l)} style={{ display: 'flex', gap: 5 }}>
                            <input type="number" min="1" className="nxm-input" placeholder={fa ? 'مبلغ پیشنهادی ($)' : 'Offer $'} value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} required />
                            <button type="submit" className="nxm-btn is-sm" disabled={busyId === l.id}>{fa ? 'ارسال' : 'Send'}</button>
                          </form>
                        )}
                      </>
                    )}
                  </article>
                );
              })
            )}
          </>
        ) : (
          <>
            <form className="nxm-glass-card" onSubmit={handleCreateListing}>
              <b style={{ fontSize: 11 }}>{fa ? 'ثبت آگهی جدید از دارایی‌های من' : 'Create Listing'}</b>
              <select className="nxm-select" value={postType} onChange={(e) => { setPostType(e.target.value); setPostAssetId(''); }}>
                <option value="vehicle">{fa ? 'خودرو' : 'Vehicle'}</option>
                <option value="property">{fa ? 'ملک / واحد' : 'Property'}</option>
              </select>
              <select className="nxm-select" value={postAssetId} onChange={(e) => setPostAssetId(e.target.value)} required>
                <option value="">{fa ? 'انتخاب دارایی متعلق به شما…' : 'Select owned asset…'}</option>
                {assetChoices.map((a) => (
                  <option key={a.id} value={a.id}>
                    {postType === 'vehicle' ? `${a.model} (${a.plate || '—'})` : a.name}
                  </option>
                ))}
              </select>
              <input type="number" min="1" className="nxm-input" placeholder={fa ? 'قیمت فروش (دلار)' : 'Asking Price ($)'} value={postPrice} onChange={(e) => setPostPrice(e.target.value)} required />
              <input type="text" maxLength={200} className="nxm-input" placeholder={fa ? 'توضیحات کوتاه (اختیاری)' : 'Short note'} value={postDesc} onChange={(e) => setPostDesc(e.target.value)} />
              <button type="submit" className="nxm-btn" disabled={busyId === 'post' || !postAssetId || !postPrice}>
                {busyId === 'post' ? '…' : (fa ? 'انتشار آگهی' : 'Publish Listing')}
              </button>
            </form>

            <section className="nxm-glass-card">
              <b style={{ fontSize: 11 }}>{fa ? 'پیشنهادهای دریافتی روی آگهی‌های من' : 'Incoming Offers'}</b>
              {offers.length === 0 ? (
                <div className="nxm-empty" style={{ padding: 10 }}>{fa ? 'پیشنهاد خرید جدیدی دریافت نشده است.' : 'No pending offers.'}</div>
              ) : (
                offers.map((o) => (
                  <div key={o.id} style={{ padding: 7, borderRadius: 9, border: '1px solid rgba(56,189,248,0.25)', background: 'rgba(6,16,30,0.65)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <b style={{ fontSize: 10 }}>{o.listing_title}</b>
                    <small style={{ fontSize: 9, color: '#cbd5e1' }}>
                      {o.buyer_username} · <b style={{ color: '#4ade80' }} dir="ltr">${formatMoney(o.offer_price, false)}</b>
                    </small>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button type="button" className="nxm-btn is-sm is-green" style={{ flex: 1 }} disabled={busyId === o.id} onClick={() => handleRespondOffer(o, true)}>
                        {fa ? 'قبول و انتقال مالکیت' : 'Accept'}
                      </button>
                      <button type="button" className="nxm-btn is-sm is-red" disabled={busyId === o.id} onClick={() => handleRespondOffer(o, false)}>
                        {fa ? 'رد' : 'Reject'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
