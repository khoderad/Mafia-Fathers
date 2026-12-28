import { supabase } from '../supabaseClient';

function reqId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const BANK_INVEST_PLANS = [
  { days: 7, rate: 10, labelFa: '۱۰ درصد — ۷ روز', labelEn: '10% — 7 days' },
  { days: 14, rate: 20, labelFa: '۲۰ درصد — ۱۴ روز', labelEn: '20% — 14 days' },
  { days: 21, rate: 30, labelFa: '۳۰ درصد — ۲۱ روز', labelEn: '30% — 21 days' },
  { days: 28, rate: 40, labelFa: '۴۰ درصد — ۲۸ روز', labelEn: '40% — 28 days' },
];

export const DEGREE_PROGRAMS = [
  { code: 'nursing', titleFa: 'پزشکی / پرستاری', fee: 5000, hours: 24, icon: '🩺' },
  { code: 'officer', titleFa: 'افسری', fee: 3000, hours: 24, icon: '🛡️' },
  { code: 'management', titleFa: 'مدیریت', fee: 3000, hours: 24, icon: '📊' },
];

export const DRIVING_LICENSE_TIERS = [
  { level: 1, titleFa: 'گواهینامه سطح ۱', fee: 1000, hours: 6, icon: '🚗' },
  { level: 2, titleFa: 'گواهینامه سطح ۲', fee: 2000, hours: 24, icon: '🚙' },
  { level: 3, titleFa: 'گواهینامه سطح ۳', fee: 3000, hours: 48, icon: '🚚' },
];

export const SHOP_MOBILE_LIST = [
  { key: 'mob_nx_lite', name: 'گوشی نکسورا لایت', price: 450, icon: '📱' },
  { key: 'mob_nx_pro', name: 'گوشی نکسورا پرو ۵G', price: 1150, icon: '📱' },
  { key: 'mob_nx_ultra', name: 'گوشی نکسورا اولترا', price: 1850, icon: '📲' },
  { key: 'mob_nx_fold', name: 'گوشی تاشو نکسورا فولد', price: 2400, icon: '📲' },
];

export const SHOP_JEWELRY_LIST = [
  { key: 'jew_silver_ring', name: 'انگشتر نقره ایتالیایی', price: 650, icon: '💍' },
  { key: 'jew_gold_chain', name: 'گردنبند طلای ۱۸ عیار', price: 1800, icon: '📿' },
  { key: 'jew_emerald', name: 'سرویس زمرد سلطنتی', price: 4200, icon: '💎' },
  { key: 'jew_luxury_watch', name: 'ساعت طلای کلاسیک', price: 6500, icon: '⌚' },
];

export const SHOP_CAR_LIST = [
  { key: 'car_eco_sedan', name: 'سدان شهری کومپکت', tier: 'اقتصادی', price: 9500, icon: '🚗' },
  { key: 'car_mid_suv', name: 'کراس‌اوور خانوادگی', tier: 'مناسب', price: 26000, icon: '🚙' },
  { key: 'car_lux_gt', name: 'کوپه لاکچری GT', tier: 'لاکچری', price: 68000, icon: '🏎️' },
  { key: 'car_sup_carbon', name: 'هایپرکار کربن نکسورا', tier: 'سوپر لاکچری', price: 185000, icon: '🏎️' },
];

function mapErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    INVALID_AMOUNT: 'مبلغ واردشده معتبر نیست.',
    NOT_ENOUGH_CASH: 'موجودی نقد کیف پول شما کافی نیست.',
    NOT_ENOUGH_BANK_BALANCE: 'موجودی حساب بانکی شما کافی نیست.',
    ACCOUNT_NOT_FOUND: 'شماره حساب بانکی یافت نشد.',
    CANNOT_TRANSFER_TO_SELF: 'نمی‌توانید به حساب خودتان انتقال دهید.',
    DEGREE_ALREADY_OWNED: 'شما این مدرک را قبلاً دریافت کرده‌اید.',
    DEGREE_COOLDOWN_ACTIVE: 'برای دریافت مدرک دانشگاهی بعدی باید ۷ روز از دریافت آخرین مدرک بگذرد.',
    LICENSE_ALREADY_OWNED: 'این سطح از گواهینامه را قبلاً دریافت کرده‌اید.',
    LICENSE_LEVEL_1_REQUIRED: 'ابتدا باید گواهینامه سطح ۱ را دریافت کنید.',
    LICENSE_LEVELS_1_AND_2_REQUIRED: 'برای دریافت سطح ۳ ابتدا باید گواهینامه‌های سطح ۱ و ۲ را دریافت کنید.',
    LICENSE_COOLDOWN_3_DAYS: 'برای درخواست گواهینامه سطح ۲ باید ۳ روز کامل از دریافت سطح ۱ گذشته باشد.',
    LICENSE_COOLDOWN_5_DAYS: 'برای درخواست گواهینامه سطح ۳ باید ۵ روز کامل از دریافت سطح ۲ گذشته باشد.',
    ENROLLMENT_IN_PROGRESS: 'دوره این مدرک/گواهینامه هم‌اکنون در حال گذراندن است.',
    NOT_READY_YET: 'مدت زمان دوره هنوز به پایان نرسیده است.',
    INVESTMENT_NOT_MATURED: 'سررسید این سرمایه‌گذاری هنوز فرا نرسیده است.',
    DRIVING_LICENSE_REQUIRED: 'برای خرید خودرو داشتن گواهینامه رانندگی معتبر الزامی است.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'عملیات این ساختمان در سرور در دسترس نیست؛ نسخه و دسترسی توابع دیتابیس باید بررسی شود.'
      : 'This building operation is unavailable. Verify the deployed database RPC version and permissions.';
  }
  return raw;
}

export async function loadBankState(userId) {
  if (!supabase || !userId) return { cash: 0, bank: 0, accountNumber: '', investments: [] };
  const [wRes, pRes, iRes] = await Promise.all([
    supabase.from('player_wallets').select('balance,bank_account_balance').eq('user_id', userId).maybeSingle(),
    supabase.from('profiles').select('bank_account_number').eq('id', userId).maybeSingle(),
    supabase.from('bank_investments').select('*').eq('user_id', userId).eq('status', 'active').order('matures_at', { ascending: true }),
  ]);
  return {
    cash: Number(wRes.data?.balance || 0),
    bank: Number(wRes.data?.bank_account_balance || 0),
    accountNumber: pRes.data?.bank_account_number || '',
    investments: iRes.data || [],
  };
}

export async function bankDeposit(amount) {
  const { data, error } = await supabase.rpc('bank_deposit_v1', { p_amount: Number(amount), p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function bankWithdraw(amount) {
  const { data, error } = await supabase.rpc('bank_withdraw_v1', { p_amount: Number(amount), p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function bankInvest(amount, durationDays) {
  const { data, error } = await supabase.rpc('bank_invest_v1', { p_amount: Number(amount), p_duration_days: Number(durationDays), p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function bankClaimInvestment(id) {
  const { data, error } = await supabase.rpc('bank_claim_investment_v1', { p_investment_id: id, p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function lookupAccountOwner(accountNumber) {
  const { data, error } = await supabase.rpc('lookup_player_by_account_v1', { p_account_number: String(accountNumber || '').trim() });
  if (error) return { ok: false, error: mapErr(error) };
  if (!data) return { ok: false, error: 'حساب بانکی با این شماره یافت نشد.' };
  return { ok: true, data };
}

export async function bankTransferByAccount(accountNumber, amount) {
  const { data, error } = await supabase.rpc('bank_transfer_by_account_v1', {
    p_account_number: String(accountNumber || '').trim(),
    p_amount: Number(amount),
    p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function loadMunicipalityState(userId) {
  if (!supabase || !userId) return { degrees: [], degreeRecords: [], enrollments: [], licenses: [] };
  const [degRes, enrRes, storesRes, taxiRes, realRes] = await Promise.all([
    supabase.from('player_degrees').select('degree_code,issued_at').eq('user_id', userId).order('issued_at', { ascending: false }),
    supabase.from('player_degree_enrollments').select('*').eq('user_id', userId).eq('status', 'in_progress').order('started_at', { ascending: false }),
    supabase.from('player_store_jobs').select('id,store_name,store_type,status').eq('user_id', userId),
    supabase.from('player_taxi_companies').select('id,company_name,status').eq('user_id', userId),
    supabase.from('player_realtors').select('id,status').eq('user_id', userId),
  ]);
  const licenses = [
    ...(storesRes.data || []).map((s) => ({ type: 'store', id: s.id, name: s.store_name, status: s.status })),
    ...(taxiRes.data || []).map((t) => ({ type: 'taxi', id: t.id, name: t.company_name, status: t.status })),
    ...(realRes.data || []).map((r) => ({ type: 'realtor', id: r.id, name: 'مجوز مشاور املاک', status: r.status })),
  ];
  return {
    degrees: (degRes.data || []).map((d) => d.degree_code),
    degreeRecords: degRes.data || [],
    enrollments: enrRes.data || [],
    licenses,
  };
}

export async function startDegreeEnrollment(degreeCode) {
  const { data, error } = await supabase.rpc('start_degree_enrollment_v1', { p_degree_code: degreeCode, p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function claimDegreeEnrollment(id) {
  const { data, error } = await supabase.rpc('claim_degree_enrollment_v1', { p_enrollment_id: id });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function renewPlayerLicense(type, id) {
  const { data, error } = await supabase.rpc('renew_player_license_v1', { p_license_type: type, p_license_id: id, p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function loadPoliceState(userId) {
  if (!supabase || !userId) return { certificates: [], enrollments: [], career: null };
  const [certRes, enrRes, careerRes] = await Promise.all([
    supabase.from('player_certificates').select('certificate_name,issued_at,is_valid').eq('user_id', userId).order('issued_at', { ascending: false }),
    supabase.from('player_license_enrollments').select('*').eq('user_id', userId).eq('status', 'in_progress').order('started_at', { ascending: false }),
    supabase.from('player_career_state').select('criminal_record,last_arrested_at').eq('user_id', userId).maybeSingle(),
  ]);
  return {
    certificates: certRes.data || [],
    enrollments: enrRes.data || [],
    career: careerRes.data || null,
  };
}

export async function startDrivingLicense(level) {
  const { data, error } = await supabase.rpc('start_driving_license_v1', { p_level: Number(level), p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function claimDrivingLicense(id) {
  const { data, error } = await supabase.rpc('claim_driving_license_v1', { p_enrollment_id: id });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function loadTaxiDirectory() {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('get_taxi_directory_v1');
  return error || !Array.isArray(data) ? [] : data;
}

export async function loadShopDirectory() {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('get_public_shop_directory_v1');
  return error || !Array.isArray(data) ? [] : data;
}

export async function loadOwnedMobilesAndJewelry(userId) {
  if (!supabase || !userId) return { mobiles: [], jewelry: [] };
  const [mRes, jRes] = await Promise.all([
    supabase.from('player_mobile_items').select('*').eq('user_id', userId).order('purchased_at', { ascending: false }),
    supabase.from('player_jewelry_items').select('*').eq('user_id', userId).order('purchased_at', { ascending: false }),
  ]);
  return { mobiles: mRes.data || [], jewelry: jRes.data || [] };
}

export async function buyShopMobile(item) {
  const { data, error } = await supabase.rpc('buy_shop_mobile_v1', {
    p_item_key: item.key, p_item_name: item.name, p_price: item.price, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function buyShopJewelry(item) {
  const { data, error } = await supabase.rpc('buy_shop_jewelry_v1', {
    p_item_key: item.key, p_item_name: item.name, p_price: item.price, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function buyDealershipCar(car) {
  const { data, error } = await supabase.rpc('buy_dealership_car_v1', {
    p_car_key: car.key, p_car_name: car.name, p_price: car.price, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}
