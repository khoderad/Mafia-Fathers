import { supabase } from '../supabaseClient';

export const REALTOR_JOB_CONFIG = {
  minCapital: 10000,
  licenseFee: 1000,
  saleRatio: 0.9,
  commissionRatio: 0.1,
  image: '/management/job-realtor.jpg',
};

export function formatStarString(rating) {
  const num = Math.max(0, Math.min(5, Number(rating) || 0));
  const full = Math.round(num);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

export function isRealtorUnit(unit, buildingLookup = new Map()) {
  const b = unit.building || buildingLookup.get(unit.building_id) || null;
  const bType = String(b?.building_type || '').toLowerCase();
  const bName = String(b?.name || '').toLowerCase();
  const use = String(unit.property_use || '').toLowerCase();
  return (
    use === 'realtor' ||
    use === 'real_estate' ||
    bType === 'realtor' ||
    bType === 'real_estate' ||
    bName.includes('realtor') ||
    bName.includes('real estate') ||
    bName.includes('مشاور') ||
    bName.includes('املاک')
  );
}

function makeRequestId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function mapRealtorError(raw, fa = true) {
  const msg = String(raw || '');
  const mapFa = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    TERMS_REQUIRED: 'ابتدا شرایط و قوانین فعالیت به‌عنوان مشاور املاک را بپذیرید.',
    UNIT_REQUIRED: 'لطفاً یک واحد خالی در ساختمان مشاور املاک انتخاب کنید.',
    UNIT_NOT_OWNED: 'این واحد ملکی متعلق به حساب شما نیست.',
    UNIT_NOT_VACANT: 'این واحد قبلاً برای کسب‌وکار دیگری ثبت شده است.',
    REALTOR_UNIT_REQUIRED: 'واحد انتخاب‌شده متعلق به سازه مشاور املاک نیست.',
    ALREADY_REALTOR: 'شغل مشاور املاک قبلاً برای حساب شما ثبت شده است.',
    CAPITAL_REQUIREMENT_NOT_MET: 'موجودی حساب شما کمتر از حداقل سرمایه اولیه ۱۰٬۰۰۰ دلار است.',
    NOT_ENOUGH_CASH: 'موجودی حساب برای انجام این تراکنش کافی نیست.',
    WALLET_NOT_FOUND: 'کیف‌پول بازیکن در سرور یافت نشد.',
    CANNOT_LIST_WITH_SELF: 'نمی‌توانید ملک خود را به خودتان بسپارید.',
    ALREADY_LISTED: 'این ملک هم‌اکنون در فهرست فروش فعال قرار دارد.',
    REALTOR_NOT_ELIGIBLE: 'مشاور املاک انتخاب‌شده فعال یا واجد شرایط نیست.',
    INVALID_PROPERTY_VALUE: 'ارزش معتبر ملک در سیستم ثبت نشده است.',
    LISTING_NOT_ACTIVE: 'این آگهی دیگر فعال نیست یا قبلاً فروخته شده است.',
    LISTING_NOT_FOUND: 'آگهی موردنظر یافت نشد.',
    CANNOT_BUY_OWN_PROPERTY: 'نمی‌توانید ملک متعلق به خودتان را خریداری کنید.',
    REALTOR_CANNOT_BUY_OWN_LISTING: 'مشاور املاک مجاز به خرید ملک تحت فروش خودش نیست.',
    SELLER_NO_LONGER_OWNER: 'مالکیت این ملک تغییر کرده و آگهی لغو شده است.',
    DEAL_NOT_COMPLETED: 'معامله هنوز تکمیل نشده است.',
    ONLY_BUYER_CAN_RATE: 'فقط خریدار ملک مجاز به امتیازدهی است.',
    ALREADY_RATED: 'شما قبلاً برای این معامله امتیاز ثبت کرده‌اید.',
    INVALID_RATING: 'امتیاز باید بین ۱ تا ۵ ستاره باشد.',
  };
  const hit = Object.keys(mapFa).find((k) => msg.includes(k));
  if (hit) return fa ? mapFa[hit] : hit;
  if (msg.toLowerCase().includes('could not find the function') || msg.toLowerCase().includes('does not exist')) {
    return fa
      ? 'سیستم مشاور املاک هنوز در دیتابیس فعال نشده است (فایل 20261223143000_real_estate_agent_system_v1.sql را روی Supabase اجرا کنید).'
      : 'Run migration 20261223143000_real_estate_agent_system_v1.sql on Supabase first.';
  }
  return msg;
}

export async function loadRealtorInquiry(userId, residentialCatalog = []) {
  if (!supabase || !userId) {
    return {
      realtorUnits: [],
      walletBalance: 0,
      profile: null,
      activeListingsCount: 0,
      tableReady: false,
      loaded: false,
    };
  }

  const buildingLookup = new Map((residentialCatalog || []).map((b) => [b.id, b]));

  const [unitsRes, ecoRes, realtorRes, myListingsRes] = await Promise.all([
    supabase
      .from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,property_use,business_label,building:residential_buildings(name,building_type,building_number)')
      .eq('owner_id', userId),
    supabase.rpc('get_player_economy_snapshot'),
    supabase
      .from('player_realtors')
      .select('user_id,unit_id,status,license_fee,successful_deals,total_sold_value,total_commission_earned,rating_sum,rating_count,created_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('realtor_listings')
      .select('id', { count: 'exact', head: true })
      .eq('realtor_id', userId)
      .eq('status', 'active'),
  ]);

  let unitRows = unitsRes.data || [];
  if (unitsRes.error) {
    const fb = await supabase
      .from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,property_use')
      .eq('owner_id', userId);
    unitRows = fb.data || [];
  }

  const missingBuildingIds = [
    ...new Set(unitRows.filter((u) => !u.building && u.building_id && !buildingLookup.has(u.building_id)).map((u) => u.building_id)),
  ];
  if (missingBuildingIds.length) {
    const { data: extra } = await supabase
      .from('residential_buildings')
      .select('id,name,building_type,building_number')
      .in('id', missingBuildingIds);
    (extra || []).forEach((b) => buildingLookup.set(b.id, b));
  }

  const realtorUnits = [];
  for (const u of unitRows) {
    const hasLabel = Boolean(u.business_label && String(u.business_label).trim());
    if (hasLabel) continue;
    if (!isRealtorUnit(u, buildingLookup)) continue;
    const b = u.building || buildingLookup.get(u.building_id) || null;
    realtorUnits.push({
      id: u.id,
      label: `${b?.name || 'ساختمان مشاور املاک'} · واحد ${u.unit_number} (طبقه ${u.floor_number})`,
      labelEn: `${b?.name || 'Realtor Office'} · Unit ${u.unit_number}`,
    });
  }

  const tableReady = !realtorRes.error;
  const profile = tableReady && realtorRes.data
    ? {
        ...realtorRes.data,
        rating_avg: realtorRes.data.rating_count > 0
          ? Math.round((Number(realtorRes.data.rating_sum) / Number(realtorRes.data.rating_count)) * 10) / 10
          : 0,
      }
    : null;

  return {
    realtorUnits,
    walletBalance: Number(ecoRes.data?.wallet_balance ?? 0) || 0,
    profile,
    activeListingsCount: Number(myListingsRes.count ?? 0) || 0,
    tableReady,
    loaded: true,
  };
}

export async function registerRealtorJob({ unitId, acceptedTerms }, fa = true) {
  if (!supabase) return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  const { data, error } = await supabase.rpc('register_realtor_job_wallet_v1', {
    p_unit_id: unitId,
    p_accepted_terms: Boolean(acceptedTerms),
    p_request_id: makeRequestId(),
  });
  if (error) return { ok: false, error: mapRealtorError(error.message, fa) };
  return { ok: true, data };
}

export async function loadRealtorDirectory() {
  if (!supabase) return { realtors: [], tableReady: false };
  const { data, error } = await supabase.rpc('list_realtor_directory_v1');
  if (error) return { realtors: [], tableReady: false, error: error.message };
  return { realtors: Array.isArray(data) ? data : [], tableReady: true };
}

export async function loadRealtorMarketplace(userId, residentialCatalog = []) {
  if (!supabase) {
    return { activeListings: [], myListedUnitIds: [], unratedPurchases: [], myAgentListings: [], tableReady: false };
  }
  const buildingLookup = new Map((residentialCatalog || []).map((b) => [b.id, b]));

  const [listingsRes, realtorsRes] = await Promise.all([
    supabase
      .from('realtor_listings')
      .select('id,unit_id,seller_id,realtor_id,property_value,sale_price,commission_amount,status,buyer_id,sold_at,buyer_rating,created_at')
      .or(userId ? `status.eq.active,seller_id.eq.${userId},realtor_id.eq.${userId},buyer_id.eq.${userId}` : 'status.eq.active')
      .order('created_at', { ascending: false })
      .limit(120),
    loadRealtorDirectory(),
  ]);

  if (listingsRes.error) {
    return { activeListings: [], myListedUnitIds: [], unratedPurchases: [], myAgentListings: [], tableReady: false };
  }

  const rows = listingsRes.data || [];
  const unitIds = [...new Set(rows.map((r) => r.unit_id).filter(Boolean))];
  const unitMap = new Map();
  if (unitIds.length) {
    const { data: uData } = await supabase
      .from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,property_use,building:residential_buildings(name,neighborhood,building_type,building_number)')
      .in('id', unitIds);
    (uData || []).forEach((u) => unitMap.set(u.id, u));
  }

  const missingBIds = [...new Set([...unitMap.values()].filter((u) => !u.building && u.building_id && !buildingLookup.has(u.building_id)).map((u) => u.building_id))];
  if (missingBIds.length) {
    const { data: bData } = await supabase.from('residential_buildings').select('id,name,neighborhood,building_type,building_number').in('id', missingBIds);
    (bData || []).forEach((b) => buildingLookup.set(b.id, b));
  }

  const realtorMap = new Map((realtorsRes.realtors || []).map((r) => [r.user_id, r]));
  const enriched = rows.map((r) => {
    const u = unitMap.get(r.unit_id);
    const b = u?.building || (u ? buildingLookup.get(u.building_id) : null);
    const realtor = realtorMap.get(r.realtor_id);
    return {
      ...r,
      unitNumber: u?.unit_number ?? '—',
      floorNumber: u?.floor_number ?? '—',
      propertyUse: u?.property_use ?? 'residential',
      buildingName: b?.name || 'ساختمان نکساورا',
      neighborhood: b?.neighborhood || '',
      realtorName: realtor?.display_name || realtor?.username || 'مشاور املاک',
      realtorRating: Number(realtor?.rating_avg ?? 0),
      realtorRatingCount: Number(realtor?.rating_count ?? 0),
    };
  });

  const activeListings = enriched.filter((r) => r.status === 'active');
  const myListedUnitIds = userId
    ? activeListings.filter((r) => r.seller_id === userId).map((r) => r.unit_id)
    : [];
  const unratedPurchases = userId
    ? enriched.filter((r) => r.status === 'sold' && r.buyer_id === userId && r.buyer_rating === null)
    : [];
  const myAgentListings = userId
    ? activeListings.filter((r) => r.realtor_id === userId)
    : [];

  return { activeListings, myListedUnitIds, unratedPurchases, myAgentListings, realtors: realtorsRes.realtors || [], tableReady: true };
}

export async function createRealtorListing({ unitId, realtorId }, fa = true) {
  if (!supabase) return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  const { data, error } = await supabase.rpc('create_realtor_listing_v1', {
    p_unit_id: unitId,
    p_realtor_id: realtorId,
    p_request_id: makeRequestId(),
  });
  if (error) return { ok: false, error: mapRealtorError(error.message, fa) };
  return { ok: true, data };
}

export async function cancelRealtorListing(listingId, fa = true) {
  if (!supabase) return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  const { data, error } = await supabase.rpc('cancel_realtor_listing_v1', {
    p_listing_id: listingId,
  });
  if (error) return { ok: false, error: mapRealtorError(error.message, fa) };
  return { ok: true, data };
}

export async function buyRealtorListing(listingId, fa = true) {
  if (!supabase) return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  const { data, error } = await supabase.rpc('buy_realtor_listing_wallet_v1', {
    p_listing_id: listingId,
    p_request_id: makeRequestId(),
  });
  if (error) return { ok: false, error: mapRealtorError(error.message, fa) };
  return { ok: true, data };
}

export async function rateRealtorListing(listingId, rating, fa = true) {
  if (!supabase) return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  const { data, error } = await supabase.rpc('rate_realtor_listing_v1', {
    p_listing_id: listingId,
    p_rating: Number(rating),
  });
  if (error) return { ok: false, error: mapRealtorError(error.message, fa) };
  return { ok: true, data };
}
