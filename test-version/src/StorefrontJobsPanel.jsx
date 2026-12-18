import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

function StorefrontArt({ kind }) {
  const frame = {height:104,borderRadius:12,overflow:'hidden',position:'relative',display:'grid',placeItems:'center',background:'radial-gradient(circle at 50% 5%,rgba(212,175,92,.28),transparent 58%),linear-gradient(145deg,#293b40,#11191d)'};
  const building = {position:'relative',width:'64%',height:62,marginTop:18,border:'2px solid #d5b46d',borderRadius:'5px 5px 2px 2px',background:'linear-gradient(180deg,#314950,#18272c)',boxShadow:'0 8px 18px #0008'};
  const windowStyle = {position:'absolute',bottom:7,width:17,height:22,background:'linear-gradient(135deg,#a8d1d1,#416b72)',border:'1px solid #d6bd82'};
  return <div aria-hidden="true" style={frame}>
    <div style={{position:'absolute',bottom:12,left:'12%',right:'12%',height:2,background:'#839397',opacity:.65}}/>
    {kind==='general' && <div style={building}>
      <div style={{position:'absolute',left:-8,right:-8,top:11,height:12,background:'repeating-linear-gradient(90deg,#d4ad63 0 15px,#f0d79d 15px 30px)',transform:'skewY(-2deg)',border:'1px solid #f0d79d'}}/>
      <div style={{...windowStyle,left:9}}/><div style={{...windowStyle,right:9}}/>
      <div style={{position:'absolute',bottom:0,left:'43%',width:18,height:29,background:'#b88d4b',border:'1px solid #e5c783'}}/>
      <div style={{position:'absolute',top:-5,left:'20%',right:'20%',height:5,background:'#d9bd7a'}}/>
    </div>}
    {kind==='gun' && <div style={{...building,background:'linear-gradient(180deg,#41494a,#1a2428)'}}>
      <div style={{position:'absolute',top:12,left:8,right:8,height:2,background:'#d5b46d'}}/>
      <div style={{position:'absolute',top:24,left:'18%',right:'18%',height:15,border:'2px solid #d5b46d',borderRadius:3,background:'#11191c'}}/>
      <div style={{position:'absolute',top:28,left:'32%',width:'36%',height:4,background:'#c5a35e',borderRadius:4}}/>
      <div style={{position:'absolute',top:25,left:'46%',width:5,height:12,background:'#c5a35e',transform:'rotate(28deg)'}}/>
      <div style={{position:'absolute',bottom:0,left:'42%',width:18,height:25,background:'#26363a',border:'1px solid #a88c55'}}/>
    </div>}
    {kind==='cars' && <div style={{position:'relative',width:'78%',height:48,marginTop:24}}>
      <div style={{position:'absolute',left:'18%',top:3,width:'60%',height:22,background:'linear-gradient(145deg,#8eafb4,#344f57)',clipPath:'polygon(18% 0,78% 0,100% 100%,0 100%)',border:'1px solid #e0c47e'}}/>
      <div style={{position:'absolute',left:0,right:0,bottom:7,height:25,border:'2px solid #d5b46d',borderRadius:'12px 16px 6px 6px',background:'linear-gradient(135deg,#405a61,#18262b)',boxShadow:'0 7px 12px #0009'}}/>
      <div style={{position:'absolute',left:'17%',bottom:0,width:16,height:16,borderRadius:'50%',background:'#101619',border:'3px solid #aeb8b7'}}/>
      <div style={{position:'absolute',right:'17%',bottom:0,width:16,height:16,borderRadius:'50%',background:'#101619',border:'3px solid #aeb8b7'}}/>
    </div>}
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
        error.message === 'NOT_A_COMMERCIAL_SHOP' ? 'این واحد متعلق به ساختمان تجاری واجد شرایط نیست.' :
        error.message === 'SHOP_ALREADY_REGISTERED' || error.message === 'BUSINESS_ALREADY_REGISTERED' ? 'این واحد یا کسب‌وکار قبلاً ثبت شده است.' :
        error.message === 'ANOTHER_COMMERCIAL_BUSINESS_ACTIVE' || error.message === 'ANOTHER_PROFESSION_ALREADY_ACTIVE' ? 'ابتدا وضعیت کسب‌وکار تجاری یا شغل فعال قبلی را تعیین تکلیف کن.' :
        error.message === 'WALLET_MODE_NOT_ACTIVE' ? 'سامانه کیف پول بازی در حال حاضر فعال نیست.' :
        error.message === 'WALLET_NOT_FOUND' ? 'کیف پول بازیکن پیدا نشد.' :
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
      <label style={{ display: 'block', fontSize: 12, marginBottom: 5 }}>واحد شاپ خالی در املاک شما</label>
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
