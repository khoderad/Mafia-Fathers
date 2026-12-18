import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

function StorefrontArt({ kind }) {
  return <div aria-hidden="true" style={{ height: 104, borderRadius: 12, overflow: 'hidden', background: 'linear-gradient(145deg,#26363a,#111b20)', display: 'grid', placeItems: 'center', position: 'relative' }}>
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 0%,rgba(212,175,92,.22),transparent 65%)' }} />
    <svg viewBox="0 0 180 100" width="100%" height="100%">
      <path d="M20 83H160" stroke="#718087" strokeWidth="2" opacity=".6" />
      {kind === 'general' && <g><path d="M40 42L50 23H130L140 42V79H40Z" fill="#263c43" stroke="#d5b46d" strokeWidth="2" /><path d="M35 42H145L137 54H43Z" fill="#c59b52" stroke="#e6ca8c" strokeWidth="1.5" /><path d="M49 54H131V79H49Z" fill="#17272d" /><path d="M58 59H82V79H58ZM99 59H122V72H99Z" fill="#79a5a8" opacity=".8" /><path d="M84 59H96V79H84Z" fill="#c59b52" /><path d="M56 31H124" stroke="#e8d6aa" strokeWidth="3" strokeLinecap="round" /></g>}
      {kind === 'gun' && <g><path d="M40 42L50 23H130L140 42V79H40Z" fill="#303b3e" stroke="#d5b46d" strokeWidth="2" /><path d="M35 42H145L137 54H43Z" fill="#59656a" stroke="#d5b46d" strokeWidth="1.5" /><path d="M50 55H130V79H50Z" fill="#172126" /><path d="M62 64H116" stroke="#d5b46d" strokeWidth="4" strokeLinecap="round" /><path d="M88 58L97 64L88 70L79 64Z" fill="#c59b52" /><circle cx="88" cy="64" r="15" fill="none" stroke="#c59b52" strokeWidth="1.5" opacity=".65" /><path d="M88 48V54M88 74V80M72 64H78M98 64H104" stroke="#e4c783" strokeWidth="1.5" /></g>}
      {kind === 'cars' && <g><path d="M33 58L43 45Q47 40 56 40H119Q127 40 132 47L145 58V75H33Z" fill="#263c43" stroke="#d5b46d" strokeWidth="2" /><path d="M54 43H116L127 57H44Z" fill="#80a5ad" opacity=".85" /><path d="M34 61H144" stroke="#e5c477" strokeWidth="2" /><circle cx="57" cy="75" r="9" fill="#11191c" stroke="#b6c0c1" strokeWidth="3" /><circle cx="121" cy="75" r="9" fill="#11191c" stroke="#b6c0c1" strokeWidth="3" /></g>}
    </svg>
  </div>;
}

export default function StorefrontJobsPanel() {
  const [kind, setKind] = useState('general_shop');
  const [businessName, setBusinessName] = useState('');
  const [shopType, setShopType] = useState('jewelry');
  const [unitId, setUnitId] = useState('');
  const [units, setUnits] = useState([]);
  const [walletBalance, setWalletBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState(false);
  const choices = [
    { id: 'general_shop', title: 'فروشگاه معمولی', fee: 1000, capital: 50000, art: 'general' },
    { id: 'gun_shop', title: 'گان شاپ', fee: 2000, capital: 50000, art: 'gun' },
    { id: 'car_showroom', title: 'نمایشگاه خودرو', fee: 2000, capital: 100000, art: 'cars' }
  ];
  const selectedBusiness = choices.find(x => x.id === kind);
  const money = value => Number(value || 0).toLocaleString('en-US');

  const loadRequirements = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setUnits([]);
      setWalletBalance(null);
      setLoading(false);
      setMessage('برای استعلام، ابتدا وارد حساب کاربری شو.');
      setMessageError(true);
      return;
    }
    const [unitResult, walletResult, shopsResult, officesResult] = await Promise.all([
      supabase.from('residential_units').select('id,unit_number,floor_number,price,building:residential_buildings(name,building_type)').eq('owner_id', user.id).eq('property_use', 'shop').order('unit_number'),
      supabase.from('player_wallets').select('balance').eq('user_id', user.id).maybeSingle(),
      supabase.from('player_general_shops').select('unit_id').eq('owner_id', user.id),
      supabase.from('player_commercial_offices').select('unit_id,status').eq('user_id', user.id).eq('status', 'active')
    ]);
    const errors = [unitResult.error, walletResult.error, shopsResult.error, officesResult.error].filter(Boolean);
    if (errors.length) {
      setMessage('استعلام اطلاعات با خطا مواجه شد: ' + errors[0].message);
      setMessageError(true);
      setUnits([]);
      setWalletBalance(null);
    } else {
      const used = new Set([...(shopsResult.data || []).map(x => x.unit_id), ...(officesResult.data || []).map(x => x.unit_id)]);
      setUnits((unitResult.data || []).filter(unit => unit.building?.building_type === 'commercial' && !used.has(unit.id)));
      setWalletBalance(Number(walletResult.data?.balance || 0));
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadRequirements(); }, [loadRequirements]);

  const confirm = async () => {
    setMessage('');
    if (!accepted) {
      setMessage('برای ثبت شغل، ابتدا پذیرش شرایط را علامت بزن.');
      setMessageError(true);
      return;
    }
    if (businessName.trim().length < 2) {
      setMessage('نام کسب‌وکار باید حداقل ۲ حرف داشته باشد.');
      setMessageError(true);
      return;
    }
    if (!unitId) {
      setMessage('برای ثبت این شغل باید یک واحد خالی و واجد شرایط در املاک داشته باشی.');
      setMessageError(true);
      return;
    }
    if (walletBalance === null || walletBalance < selectedBusiness.capital) {
      setMessage('سرمایه موردنیاز در کیف پول موجود نیست. سرمایه کسر نمی‌شود.');
      setMessageError(true);
      return;
    }
    if (walletBalance < selectedBusiness.fee) {
      setMessage('موجودی برای پرداخت هزینه مجوز کافی نیست.');
      setMessageError(true);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc('register_storefront_job_application_v1', {
      p_business_type: kind,
      p_unit_id: unitId,
      p_business_name: businessName.trim(),
      p_shop_type: kind === 'general_shop' ? shopType : null,
      p_request_id: crypto.randomUUID()
    });
    setBusy(false);
    if (error) {
      setMessage(error.message === 'INSUFFICIENT_STARTUP_CAPITAL' ? 'سرمایه موردنیاز در کیف پول موجود نیست.' :
        error.message === 'SHOP_PROPERTY_NOT_OWNED' ? 'مالکیت واحد تأیید نشد.' :
        error.message === 'SHOP_UNIT_REQUIRED' ? 'این ملک واحد شاپ واجد شرایط نیست.' :
        error.message === 'INSUFFICIENT_FUNDS' ? 'موجودی برای هزینه مجوز کافی نیست.' : 'ثبت شغل انجام نشد: ' + error.message);
      setMessageError(true);
      await loadRequirements();
      return;
    }
    setMessage('شغل با موفقیت ثبت شد. هزینه مجوز $' + money(data?.fee || selectedBusiness.fee) + ' از کیف پول کسر شد؛ سرمایه اولیه کسر نشده است.');
    setMessageError(false);
    setBusinessName('');
    setUnitId('');
    setAccepted(false);
    await loadRequirements();
  };

  return <div style={{ padding: '4px 0 12px' }}>
    <p style={{ fontSize: 13, opacity: .72, margin: '0 0 12px' }}>نوع کسب‌وکار را انتخاب کن تا شرایط و فرم ثبت آن نمایش داده شود.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
      {choices.map(item => <button key={item.id} type="button" onClick={() => { setKind(item.id); setMessage(''); setUnitId(''); setAccepted(false); }} aria-pressed={kind === item.id} style={{ minWidth: 0, padding: 7, borderRadius: 12, border: kind === item.id ? '2px solid #d4b36c' : '1px solid rgba(255,255,255,.14)', background: kind === item.id ? 'rgba(201,164,92,.13)' : 'rgba(255,255,255,.045)', color: 'inherit', textAlign: 'center' }}>
        <StorefrontArt kind={item.art} />
        <strong style={{ display: 'block', fontSize: 11, marginTop: 7, lineHeight: 1.5 }}>{item.title}</strong>
      </button>)}
    </div>
    <div style={{ marginTop: 14, padding: 13, borderRadius: 13, border: '1px solid rgba(212,175,92,.3)', background: 'rgba(255,255,255,.035)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{ width: 48, flexShrink: 0 }}><StorefrontArt kind={selectedBusiness.art} /></div>
        <div><strong>{selectedBusiness.title}</strong><div style={{ fontSize: 11, opacity: .65 }}>فرم درخواست و ثبت کسب‌وکار</div></div>
      </div>
      <label style={{ display: 'block', fontSize: 12, marginBottom: 5 }}>نام {kind === 'general_shop' ? 'فروشگاه' : kind === 'gun_shop' ? 'گان شاپ' : 'نمایشگاه خودرو'}</label>
      <input value={businessName} onChange={event => setBusinessName(event.target.value)} maxLength={40} placeholder="نام کسب‌وکار را وارد کن" style={{ width: '100%', boxSizing: 'border-box', padding: 11, borderRadius: 9, border: '1px solid rgba(255,255,255,.17)', background: 'rgba(0,0,0,.2)', color: 'inherit', marginBottom: 11 }} />
      {kind === 'general_shop' && <><label style={{ display: 'block', fontSize: 12, marginBottom: 5 }}>حوزه فروش</label><select value={shopType} onChange={event => setShopType(event.target.value)} style={{ width: '100%', padding: 11, borderRadius: 9, background: '#202a2e', color: '#fff', border: '1px solid rgba(255,255,255,.17)', marginBottom: 11 }}>
        <option value="jewelry">جواهرات</option><option value="mobile">موبایل‌فروشی</option><option value="auto_accessories">لوازم خودرو</option><option value="grocery">هایپرمارکت</option>
      </select></>}
      <label style={{ display: 'block', fontSize: 12, marginBottom: 5 }}>واحد تجاری متعلق به شما</label>
      <select value={unitId} onChange={event => setUnitId(event.target.value)} disabled={loading || !units.length} style={{ width: '100%', padding: 11, borderRadius: 9, background: '#202a2e', color: '#fff', border: '1px solid rgba(255,255,255,.17)' }}>
        <option value="">{loading ? 'در حال استعلام املاک...' : units.length ? 'انتخاب واحد خالی شاپ' : 'واحد خالی واجد شرایط در املاک پیدا نشد'}</option>
        {units.map(unit => <option key={unit.id} value={unit.id}>{unit.building?.name || 'ساختمان تجاری'} · واحد {unit.unit_number} · طبقه {unit.floor_number}</option>)}
      </select>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
        <div style={{ padding: 10, borderRadius: 9, background: 'rgba(255,255,255,.045)' }}><small style={{ opacity: .65 }}>هزینه مجوز</small><strong style={{ display: 'block', color: '#e4c47d' }}>{'$' + money(selectedBusiness.fee)}</strong><small style={{ fontSize: 10, opacity: .6 }}>فقط هنگام تأیید کسر می‌شود</small></div>
        <div style={{ padding: 10, borderRadius: 9, background: 'rgba(255,255,255,.045)' }}><small style={{ opacity: .65 }}>سرمایه موردنیاز</small><strong style={{ display: 'block' }}>{'$' + money(selectedBusiness.capital)}</strong><small style={{ fontSize: 10, opacity: .6 }}>فقط استعلام؛ بدون کسر</small></div>
      </div>
      <div style={{ marginTop: 9, fontSize: 12, display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>موجودی کیف پول</span><b>{walletBalance === null ? 'در حال استعلام...' : '$' + money(walletBalance)}</b></div>
      <div style={{ fontSize: 11, marginTop: 5, color: walletBalance !== null && walletBalance >= selectedBusiness.capital ? '#8fd2a5' : '#e5b978' }}>{walletBalance === null ? 'وضعیت سرمایه در حال بررسی است.' : walletBalance >= selectedBusiness.capital ? '✓ سرمایه اولیه تأیید می‌شود.' : '✕ سرمایه اولیه کافی نیست.'}</div>
      <div style={{ marginTop: 12, padding: 10, borderRadius: 9, background: 'rgba(255,255,255,.035)', fontSize: 11, lineHeight: 1.8, opacity: .8 }}><b>شرط مالکیت:</b> باید یک واحد تجاری خالی از نوع شاپ در املاک خود داشته باشی. برای خرید واحد، روی سازه شاپ در نقشه شهر بزن و واحد موردنظر را خریداری کن.</div>
      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 9, margin: '13px 0', fontSize: 12, lineHeight: 1.8 }}><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} style={{ width: 17, height: 17, marginTop: 3, accentColor: '#c9a45c' }} /><span>موارد بالا و شرایط ثبت این کسب‌وکار را قبول دارم.</span></label>
      <button type="button" disabled={busy || loading || !unitId || !businessName.trim() || walletBalance === null} onClick={confirm} style={{ width: '100%', padding: 12, border: 0, borderRadius: 10, background: busy ? '#776747' : 'linear-gradient(135deg,#d4b36c,#96713a)', color: '#17130d', fontWeight: 900, fontSize: 14, opacity: busy || loading || !unitId || !businessName.trim() || walletBalance === null ? .65 : 1 }}>
        {busy ? 'در حال ثبت...' : 'تأیید و ثبت شغل'}
      </button>
      {message && <p role="status" style={{ fontSize: 12, lineHeight: 1.8, color: messageError ? '#e5b978' : '#8fd2a5', margin: '10px 0 0' }}>{message}</p>}
    </div>
  </div>;
}
