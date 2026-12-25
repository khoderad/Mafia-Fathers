import { supabase } from '../supabaseClient';

function reqId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const COMMERCIAL_BUSINESS_TYPES = [
  { key: 'fashion', labelFa: 'فروشگاه پوشاک و مد', shortFa: 'فروشگاه پوشاک', group: 'store', icon: '👗', accent: '#38bdf8', dailyIncome: 3500 },
  { key: 'mobile', labelFa: 'فروشگاه موبایل و دیجیتال', shortFa: 'فروشگاه دیجیتال', group: 'store', icon: '📱', accent: '#67e8f9', dailyIncome: 4200 },
  { key: 'jewelry', labelFa: 'گالری جواهرات', shortFa: 'جواهرفروشی', group: 'store', icon: '💎', accent: '#f59e0b', dailyIncome: 6800 },
  { key: 'auto_parts', labelFa: 'لوازم خودرو', shortFa: 'لوازم خودرو', group: 'store', icon: '🛞', accent: '#fb923c', dailyIncome: 3100 },
  { key: 'grocery', labelFa: 'فروشگاه مواد غذایی', shortFa: 'سوپرمارکت', group: 'store', icon: '🛒', accent: '#34d399', dailyIncome: 2400 },
  { key: 'gun_shop', labelFa: 'گان‌شاپ مجاز', shortFa: 'گان‌شاپ', group: 'store', icon: '🎯', accent: '#f87171', dailyIncome: 5800 },
  { key: 'car_dealer', labelFa: 'نمایشگاه خودرو', shortFa: 'نمایشگاه خودرو', group: 'store', icon: '🏎️', accent: '#a78bfa', dailyIncome: 9500 },
  { key: 'taxi', labelFa: 'دفتر تاکسی‌رانی', shortFa: 'تاکسی‌رانی', group: 'taxi', icon: '🚕', accent: '#facc15', dailyIncome: 4500 },
  { key: 'realtor', labelFa: 'دفتر مشاور املاک', shortFa: 'مشاور املاک', group: 'realtor', icon: '🏢', accent: '#2dd4bf', dailyIncome: 5200 },
];

export const DECOR_ACCENT_PRESETS = [
  { key: 'cyan', labelFa: 'آبی نئونی', hex: '#38bdf8' },
  { key: 'emerald', labelFa: 'سبز زمردی', hex: '#34d399' },
  { key: 'gold', labelFa: 'طلایی لوکس', hex: '#fbbf24' },
  { key: 'violet', labelFa: 'بنفش مدرن', hex: '#a78bfa' },
  { key: 'rose', labelFa: 'قرمز نئونی', hex: '#fb7185' },
];

export const DECOR_STYLE_PRESETS = [
  { key: 'modern', labelFa: 'مدرن شیشه‌ای', floorHex: '#d5dbe4', wallHex: '#334155' },
  { key: 'warm_luxury', labelFa: 'لوکس گرم', floorHex: '#d8c3a5', wallHex: '#3f342c' },
  { key: 'dark_tech', labelFa: 'دارک تکنولوژی', floorHex: '#2c3645', wallHex: '#182230' },
];

export function getBusinessMeta(key) {
  return COMMERCIAL_BUSINESS_TYPES.find((t) => t.key === key) || {
    key: key || 'general',
    labelFa: 'واحد تجاری',
    shortFa: 'تجاری',
    group: 'store',
    icon: '🏬',
    accent: '#38bdf8',
    dailyIncome: 2200,
  };
}

export function getUnitStatus(unit) {
  if (!unit) return 'for_sale';
  if (unit.business_status === 'active' || unit.business_status === 'owned_inactive' || unit.business_status === 'for_sale') {
    return unit.business_status;
  }
  if (!unit.owner_id) return 'for_sale';
  if (unit.business_type || unit.business_label) return 'active';
  return 'owned_inactive';
}

export function mapCommercialErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    NOT_ENOUGH_BANK_BALANCE: 'موجودی حساب بانکی شما برای خرید این واحد کافی نیست.',
    UNIT_ALREADY_SOLD: 'این واحد هم‌اکنون توسط بازیکن دیگری خریداری شده است.',
    UNIT_NOT_FOR_SALE: 'این واحد برای فروش ثبت نشده است.',
    CANNOT_BUY_OWN_UNIT: 'نمی‌توانید واحد متعلق به خودتان را بخرید.',
    NOT_UNIT_OWNER: 'شما مالک این واحد نیستید.',
    RECIPIENT_NOT_FOUND: 'بازیکن مقصد با این شناسه یا نام کاربری یافت نشد.',
    CANNOT_TRANSFER_TO_SELF: 'نمی‌توانید سند واحد را به خودتان منتقل کنید.',
    INVALID_BUSINESS_NAME: 'نام کسب‌وکار باید بین ۲ تا ۴۸ کاراکتر باشد.',
    INVALID_BUSINESS_TYPE: 'نوع کسب‌وکار نامعتبر است.',
    MAX_STORE_UNITS_REACHED: 'حداکثر ۳ فروشگاه فعال برای هر بازیکن مجاز است.',
    MAX_TAXI_UNITS_REACHED: 'حداکثر ۳ واحد تاکسی‌رانی فعال مجاز است.',
    MAX_REALTOR_UNITS_REACHED: 'حداکثر ۳ واحد مشاور املاک فعال مجاز است.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'تابع موردنیاز این عملیات در سرور در دسترس نیست؛ نسخه و دسترسی توابع دیتابیس باید بررسی شود.'
      : 'The required server operation is unavailable. Verify the deployed database RPC version and permissions.';
  }
  return raw;
}

export async function loadCommercialUnits(building) {
  if (!supabase || !building?.id) return { units: [], schemaReady: false };

  let schemaReady = true;
  let { data, error } = await supabase
    .from('residential_units')
    .select('id,building_id,unit_number,floor_number,price,owner_id,property_use,business_label,area_sqm,business_status,business_type,business_name,business_level,business_xp,daily_income,staff_count,for_sale_price,decor_config')
    .eq('building_id', building.id)
    .order('floor_number', { ascending: false })
    .order('unit_number', { ascending: true });

  if (error) {
    schemaReady = false;
    const fb = await supabase
      .from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,owner_id,property_use,business_label')
      .eq('building_id', building.id)
      .order('floor_number', { ascending: false })
      .order('unit_number', { ascending: true });
    data = (fb.data || []).map((u) => ({
      ...u,
      area_sqm: 85,
      business_status: u.owner_id ? (u.business_label ? 'active' : 'owned_inactive') : 'for_sale',
      business_type: null,
      business_name: u.business_label || null,
      business_level: 1,
      business_xp: 0,
      daily_income: 0,
      staff_count: 0,
      for_sale_price: null,
      decor_config: {},
    }));
  }

  const ownerIds = [...new Set((data || []).map((u) => u.owner_id).filter(Boolean))];
  const ownersRes = ownerIds.length
    ? await supabase.from('profiles').select('id,username').in('id', ownerIds)
    : { data: [] };
  const ownerMap = Object.fromEntries((ownersRes.data || []).map((o) => [o.id, o.username]));

  return {
    schemaReady,
    units: (data || []).map((u) => ({
      ...u,
      owner_username: u.owner_id ? (ownerMap[u.owner_id] || 'PLAYER') : null,
      business_status: getUnitStatus(u),
    })),
  };
}

export async function loadPlayerCommercialSummary(userId) {
  if (!supabase || !userId) return { bankBalance: 0, cashBalance: 0, stores: 0, taxis: 0, realtors: 0 };
  const [wRes, uRes] = await Promise.all([
    supabase.from('player_wallets').select('balance, bank_account_balance').eq('user_id', userId).maybeSingle(),
    supabase.from('residential_units').select('business_status, business_type').eq('owner_id', userId),
  ]);
  const rows = uRes.error ? [] : (uRes.data || []);
  let stores = 0;
  let taxis = 0;
  let realtors = 0;
  rows.forEach((r) => {
    if (r.business_status !== 'active') return;
    if (r.business_type === 'taxi') taxis += 1;
    else if (r.business_type === 'realtor') realtors += 1;
    else if (r.business_type) stores += 1;
  });
  return {
    bankBalance: Number(wRes.data?.bank_account_balance ?? wRes.data?.balance ?? 0),
    cashBalance: Number(wRes.data?.balance ?? 0),
    stores,
    taxis,
    realtors,
  };
}

export async function loadUnitHistory(unitId) {
  if (!supabase || !unitId) return [];
  const { data, error } = await supabase
    .from('unit_ownership_history')
    .select('*')
    .eq('unit_id', unitId)
    .order('created_at', { ascending: false })
    .limit(20);
  return error ? [] : (data || []);
}

export async function purchaseCommercialUnit(unitId, fa = true) {
  const { data, error } = await supabase.rpc('purchase_commercial_unit_bank_v1', {
    p_unit_id: unitId, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapCommercialErr(error, fa) } : { ok: true, data };
}

export async function buyResaleCommercialUnit(unitId, fa = true) {
  const { data, error } = await supabase.rpc('buy_resale_commercial_unit_bank_v1', {
    p_unit_id: unitId, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapCommercialErr(error, fa) } : { ok: true, data };
}

export async function activateCommercialBusiness(unitId, businessType, businessName, decorConfig = {}, fa = true) {
  const { data, error } = await supabase.rpc('activate_commercial_business_v1', {
    p_unit_id: unitId,
    p_business_type: businessType,
    p_business_name: String(businessName || '').trim(),
    p_decor_config: decorConfig,
    p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapCommercialErr(error, fa) } : { ok: true, data };
}

export async function pauseCommercialBusiness(unitId, fa = true) {
  const { data, error } = await supabase.rpc('pause_commercial_business_v1', {
    p_unit_id: unitId, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapCommercialErr(error, fa) } : { ok: true, data };
}

export async function updateCommercialDecor(unitId, decorConfig, fa = true) {
  const { data, error } = await supabase.rpc('update_commercial_unit_decor_v1', {
    p_unit_id: unitId, p_decor_config: decorConfig,
  });
  return error ? { ok: false, error: mapCommercialErr(error, fa) } : { ok: true, data };
}

export async function listCommercialUnitForSale(unitId, askingPrice, fa = true) {
  const { data, error } = await supabase.rpc('list_commercial_unit_for_sale_v1', {
    p_unit_id: unitId,
    p_asking_price: askingPrice == null || askingPrice === '' ? null : Number(askingPrice),
  });
  return error ? { ok: false, error: mapCommercialErr(error, fa) } : { ok: true, data };
}

export async function transferCommercialDeed(unitId, recipientIdentifier, fa = true) {
  const { data, error } = await supabase.rpc('transfer_commercial_unit_deed_v1', {
    p_unit_id: unitId,
    p_recipient_identifier: String(recipientIdentifier || '').trim(),
    p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapCommercialErr(error, fa) } : { ok: true, data };
}
