import { supabase } from '../supabaseClient';

export function formatMoney(value, fa = true) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fa ? '۰' : '0';
  return num.toLocaleString(fa ? 'fa-IR' : 'en-US');
}

export function propertyUseLabel(use, fa = true) {
  const map = {
    residential: fa ? 'مسکونی' : 'Residential',
    home: fa ? 'مسکونی' : 'Residential',
    shop: fa ? 'تجاری / فروشگاه' : 'Shop',
    retail: fa ? 'تجاری' : 'Retail',
    office: fa ? 'دفتر کار' : 'Office',
    real_estate: fa ? 'مشاور املاک' : 'Real Estate',
    taxi: fa ? 'تاکسیرانی' : 'Taxi Office',
  };
  return map[use] || (fa ? 'مسکونی' : 'Residential');
}

export function propertyImageForUse(use) {
  if (use === 'shop') return '/management/property-shop.svg';
  if (use === 'retail') return '/management/property-retail.svg';
  if (use === 'office' || use === 'real_estate' || use === 'taxi') {
    return '/management/property-office.svg';
  }
  return '/management/card-real-estate.jpg';
}

export function vehicleStatusLabel(status, fa = true) {
  const map = {
    available: fa ? 'آماده استفاده' : 'Available',
    rented: fa ? 'در اجاره' : 'Rented',
    listed: fa ? 'آگهی فروش' : 'Listed',
    fleet: fa ? 'ناوگان تاکسی' : 'Taxi Fleet',
    impounded: fa ? 'توقیف‌شده' : 'Impounded',
  };
  return map[status] || status || (fa ? 'فعال' : 'Active');
}

export async function loadOwnedProperties(userId, residentialCatalog = []) {
  if (!supabase || !userId) return { data: [], error: null };

  // Try full relational join first; fall back cleanly if FK alias isn't exposed.
  let rows = null;
  let queryError = null;

  const full = await supabase
    .from('residential_units')
    .select(
      'id,building_id,unit_number,floor_number,price,property_use,building:residential_buildings(name,neighborhood,building_type,building_number,visual_lot_index,city_streets(label))'
    )
    .eq('owner_id', userId)
    .order('floor_number', { ascending: false });

  if (!full.error) {
    rows = full.data || [];
  } else {
    const simple = await supabase
      .from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,property_use')
      .eq('owner_id', userId)
      .order('floor_number', { ascending: false });
    if (simple.error) {
      queryError = simple.error.message;
      return { data: [], error: queryError };
    }
    rows = simple.data || [];
  }

  // Build quick lookup from residentialCatalog (and fetch missing buildings if needed).
  const byId = new Map(residentialCatalog.map((b) => [b.id, b]));
  const missingBuildingIds = [
    ...new Set(
      rows
        .filter((u) => !u.building && u.building_id && !byId.has(u.building_id))
        .map((u) => u.building_id)
    ),
  ];
  if (missingBuildingIds.length) {
    const { data: extra } = await supabase
      .from('residential_buildings')
      .select('id,name,neighborhood,building_type,building_number,visual_lot_index,city_streets(label)')
      .in('id', missingBuildingIds);
    (extra || []).forEach((b) => byId.set(b.id, b));
  }

  const normalized = rows.map((u) => {
    const b = u.building || byId.get(u.building_id) || null;
    const buildingNo = b?.building_number ?? (b?.visual_lot_index != null ? Number(b.visual_lot_index) + 1 : null);
    const street = b?.city_streets?.label || b?.neighborhood || '';
    const bName = b?.name || (buildingNo ? `Building #${String(buildingNo).padStart(3, '0')}` : 'Residential Building');
    return {
      id: u.id,
      buildingId: u.building_id,
      name: `${bName} · واحد ${u.unit_number}`,
      nameEn: `${bName} · Unit ${u.unit_number}`,
      floor: u.floor_number,
      unitNumber: u.unit_number,
      price: Number(u.price || 0),
      use: u.property_use || 'residential',
      address: [
        buildingNo != null ? `#${String(buildingNo).padStart(3, '0')}` : null,
        street || null,
        `طبقه ${u.floor_number}`,
      ]
        .filter(Boolean)
        .join(' · '),
      addressEn: [
        buildingNo != null ? `#${String(buildingNo).padStart(3, '0')}` : null,
        street || null,
        `Floor ${u.floor_number}`,
      ]
        .filter(Boolean)
        .join(' · '),
      image: propertyImageForUse(u.property_use),
    };
  });

  return { data: normalized, error: null };
}

export async function loadOwnedVehicles(userId) {
  if (!supabase || !userId) return { data: [], error: null };
  const { data, error } = await supabase
    .from('player_vehicles')
    .select('id,make_model,plate,base_price,condition_percent,status,created_at')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };

  const normalized = (data || []).map((v) => ({
    id: v.id,
    model: v.make_model || 'Vehicle',
    plate: v.plate || '—',
    price: Number(v.base_price || 0),
    condition: v.condition_percent != null ? Number(v.condition_percent) : null,
    status: v.status || 'available',
    image: '/management/card-parking.jpg',
  }));
  return { data: normalized, error: null };
}

export async function loadEconomySnapshot() {
  if (!supabase) return { data: null, error: null };
  const { data, error } = await supabase.rpc('get_player_economy_snapshot');
  if (error) return { data: null, error: error.message };
  return { data: data || null, error: null };
}

export async function loadJobSummary(userId) {
  if (!supabase || !userId) return { data: null, error: null };

  const [regularRes, partTimeRes, saveRes] = await Promise.all([
    supabase.rpc('get_active_regular_job_wallet_v1'),
    supabase.rpc('get_part_time_jobs_wallet_v1'),
    supabase.from('game_saves').select('save_data').eq('user_id', userId).maybeSingle(),
  ]);

  const savedCareer = saveRes.data?.save_data?.career || null;
  const partTimeJobs = Array.isArray(partTimeRes.data?.active_jobs)
    ? partTimeRes.data.active_jobs
    : [];
  const completedToday = Number(partTimeRes.data?.completed_tasks || 0);
  const dailyLimit = Number(partTimeRes.data?.daily_limit || 10);

  return {
    data: {
      regularJob: regularRes.error ? null : regularRes.data || null,
      savedCareer,
      partTimeJobs,
      completedToday,
      dailyLimit,
    },
    error: regularRes.error && partTimeRes.error && saveRes.error
      ? regularRes.error.message
      : null,
  };
}

export const GOVERNMENT_JOBS = [
  {
    id: 'hospital',
    titleFa: 'بیمارستان',
    titleEn: 'Hospital',
    dailySalary: 800,
    requiredDegree: 'nursing',
    degreeLabelFa: 'مدرک دانشگاهی پرستاری',
    degreeLabelEn: 'Nursing University Degree',
    requiresGun: false,
    image: '/management/job-hospital.jpg',
    icon: 'hospital',
  },
  {
    id: 'police',
    titleFa: 'کارمند پلیس',
    titleEn: 'Police Officer',
    dailySalary: 800,
    requiredDegree: 'officer',
    degreeLabelFa: 'مدرک دانشگاهی افسری',
    degreeLabelEn: 'Police Academy Degree',
    requiresGun: true,
    image: '/management/job-police.jpg',
    icon: 'police',
  },
  {
    id: 'municipal',
    titleFa: 'کارمند شهرداری',
    titleEn: 'Municipality',
    dailySalary: 900,
    requiredDegree: 'management',
    degreeLabelFa: 'مدرک دانشگاهی مدیریت',
    degreeLabelEn: 'Management University Degree',
    requiresGun: false,
    image: '/management/job-municipality.jpg',
    icon: 'municipal',
  },
  {
    id: 'bank',
    titleFa: 'کارمند بانک',
    titleEn: 'Bank Employee',
    dailySalary: 700,
    requiredDegree: 'management',
    degreeLabelFa: 'مدرک دانشگاهی مدیریت',
    degreeLabelEn: 'Management University Degree',
    requiresGun: false,
    image: '/management/job-bank.jpg',
    icon: 'bank',
  },
];

export async function loadGovernmentJobInquiry(userId) {
  if (!supabase || !userId) {
    return {
      degrees: [],
      degreesTableReady: false,
      hasGunWeapon: false,
      gunPurchaseCount: 0,
      gunCheckReady: false,
      activeCareerId: null,
      activeCareerRank: 0,
      criminalRecord: false,
      jailedUntil: null,
    };
  }

  const [degRes, gunRes, stateRes, saveRes] = await Promise.all([
    supabase.from('player_degrees').select('degree_code').eq('user_id', userId),
    supabase
      .from('wallet_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('reference_type', 'gun_shop_purchase'),
    supabase
      .from('player_career_state')
      .select('career_id,career_rank,criminal_record,jailed_until')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase.from('game_saves').select('save_data').eq('user_id', userId).maybeSingle(),
  ]);

  const degreesTableReady = !degRes.error;
  const degrees = degreesTableReady ? (degRes.data || []).map((r) => r.degree_code) : [];

  const gunCheckReady = !gunRes.error;
  const gunPurchaseCount = gunCheckReady ? Number(gunRes.count || 0) : 0;

  const savedData = saveRes.data?.save_data || {};
  const careerRow = !stateRes.error && stateRes.data ? stateRes.data : null;

  const activeCareerId = careerRow?.career_id || savedData?.career?.id || null;
  const activeCareerRank = Number(careerRow?.career_rank ?? savedData?.career?.rank ?? 0) || 0;
  const criminalRecord = Boolean(careerRow?.criminal_record ?? savedData?.criminalRecord ?? false);
  const jailedUntil = careerRow?.jailed_until || savedData?.jailUntil || null;

  return {
    degrees,
    degreesTableReady,
    hasGunWeapon: gunPurchaseCount > 0,
    gunPurchaseCount,
    gunCheckReady,
    activeCareerId,
    activeCareerRank,
    criminalRecord,
    jailedUntil,
  };
}

export async function confirmGovernmentJob(jobId, fa = true) {
  if (!supabase) {
    return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server connection unavailable.' };
  }
  const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const { data, error } = await supabase.rpc('confirm_player_career_wallet_v1', {
    p_career_id: jobId,
    p_secondary_career: null,
    p_request_id: requestId,
  });

  if (error) {
    const code = String(error.message || '');
    const mapFa = {
      AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
      CRIMINAL_RECORD_BLOCKS_GOVERNMENT_CAREER: 'به دلیل سابقه کیفری (دستگیری در سرقت)، امکان استخدام در مشاغل دولتی وجود ندارد.',
      PART_TIME_JOBS_MUST_BE_REDUCED_TO_ONE: 'ابتدا تعداد مشاغل پاره‌وقت خود را به حداکثر ۱ مورد کاهش دهید.',
      PLAYER_IS_IN_JAIL: 'در حال حاضر در زندان هستید و نمی‌توانید شغل ثبت کنید.',
      ACTIVE_JOB_IN_PROGRESS: 'ابتدا مأموریت یا کار فعال فعلی خود را به پایان برسانید.',
      INVALID_CAREER: 'ثبت این شغل هنوز در سرور فعال نشده است (migration بیمارستان باید روی Supabase اجرا شود).',
      DEGREE_REQUIRED: 'مدرک دانشگاهی مورد نیاز برای این شغل تأیید نشده است.',
      WEAPON_REQUIRED: 'خرید حداقل یک اسلحه از گان شاپ برای شغل پلیس الزامی است.',
      WALLET_MODE_NOT_ACTIVE: 'حالت کیف‌پول سرور هنوز فعال نیست.',
      PLAYER_SAVE_NOT_FOUND: 'اطلاعات ذخیره بازیکن در سرور یافت نشد.',
    };
    const matched = Object.keys(mapFa).find((k) => code.includes(k));
    return {
      ok: false,
      error: matched ? (fa ? mapFa[matched] : matched) : code,
    };
  }

  return { ok: true, data };
}

export const STORE_CATEGORIES = [
  { id: 'jewelry', labelFa: 'جواهرات', labelEn: 'Jewelry' },
  { id: 'mobile', labelFa: 'موبایل فروشی', labelEn: 'Mobile Store' },
  { id: 'fashion', labelFa: 'بوتیک لباس', labelEn: 'Fashion Boutique' },
  { id: 'auto_parts', labelFa: 'لوازم خودرو', labelEn: 'Auto Parts' },
  { id: 'grocery', labelFa: 'مواد غذایی', labelEn: 'Grocery' },
];

export const STORE_JOB_TYPES = [
  {
    id: 'regular_store',
    titleFa: 'فروشگاه معمولی',
    titleEn: 'Regular Store',
    licenseFee: 1000,
    requiredCapital: 50000,
    image: '/management/job-store.jpg',
    unitHintFa: 'برای خرید روی سازه شاپ کلیک می‌کنید و واحد مورد نظر را خرید می‌کنید.',
    unitHintEn: 'Click the Shop building on the map to purchase a unit.',
  },
  {
    id: 'gun_shop',
    titleFa: 'گان شاپ',
    titleEn: 'Gun Shop',
    licenseFee: 2000,
    requiredCapital: 50000,
    image: '/management/job-gunshop.jpg',
    unitHintFa: 'برای خرید روی سازه گان شاپ کلیک می‌کنید و واحد مورد نظر را خرید می‌کنید.',
    unitHintEn: 'Click the Gun Shop building on the map to purchase a unit.',
  },
];

function isGunShopUnit(unit, buildingLookup) {
  const b = unit.building || buildingLookup.get(unit.building_id) || null;
  const bType = String(b?.building_type || '').toLowerCase();
  const bName = String(b?.name || '').toLowerCase();
  const use = String(unit.property_use || '').toLowerCase();
  return (
    use === 'gun_shop' ||
    bType === 'gunshop' ||
    bType === 'gun_shop' ||
    bName.includes('gun') ||
    bName.includes('گان')
  );
}

export async function loadStoreJobInquiry(userId, residentialCatalog = []) {
  if (!supabase || !userId) {
    return {
      shopUnits: [],
      gunShopUnits: [],
      walletBalance: 0,
      registeredStores: [],
      storeTableReady: false,
      loaded: false,
    };
  }

  const buildingLookup = new Map((residentialCatalog || []).map((b) => [b.id, b]));

  const [unitsRes, ecoRes, storesRes] = await Promise.all([
    supabase
      .from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,property_use,business_label,building:residential_buildings(name,building_type,building_number)')
      .eq('owner_id', userId),
    supabase.rpc('get_player_economy_snapshot'),
    supabase
      .from('player_store_jobs')
      .select('id,store_type,store_name,category,unit_id,license_fee,status,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  let unitRows = unitsRes.data || [];
  if (unitsRes.error) {
    // Fallback if business_label column or FK alias isn't exposed.
    const fb = await supabase
      .from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,property_use')
      .eq('owner_id', userId);
    unitRows = fb.data || [];
  }

  const storeTableReady = !storesRes.error;
  const registeredStores = storeTableReady ? (storesRes.data || []) : [];
  const usedUnitIds = new Set(registeredStores.map((s) => s.unit_id));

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

  const vacantUnits = unitRows.filter((u) => {
    const hasLabel = Boolean(u.business_label && String(u.business_label).trim());
    return !hasLabel && !usedUnitIds.has(u.id);
  });

  const shopUnits = [];
  const gunShopUnits = [];
  for (const u of vacantUnits) {
    const b = u.building || buildingLookup.get(u.building_id) || null;
    const use = String(u.property_use || '').toLowerCase();
    const gun = isGunShopUnit(u, buildingLookup);
    const label = `${b?.name || 'Building'} · واحد ${u.unit_number} (طبقه ${u.floor_number})`;
    const normalized = { id: u.id, label, labelEn: `${b?.name || 'Building'} · Unit ${u.unit_number}`, unitNumber: u.unit_number, floor: u.floor_number };
    if (gun) {
      gunShopUnits.push(normalized);
    } else if (use === 'shop' || use === 'commercial') {
      shopUnits.push(normalized);
    }
  }

  const walletBalance = Number(ecoRes.data?.wallet_balance ?? 0) || 0;

  return {
    shopUnits,
    gunShopUnits,
    walletBalance,
    registeredStores,
    storeTableReady,
    loaded: true,
  };
}

export async function registerStoreJob({ storeType, storeName, category = null, unitId }, fa = true) {
  if (!supabase) {
    return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  }
  const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const { data, error } = await supabase.rpc('register_store_job_wallet_v1', {
    p_store_type: storeType,
    p_store_name: String(storeName || '').trim(),
    p_category: storeType === 'regular_store' ? category : null,
    p_unit_id: unitId,
    p_request_id: requestId,
  });

  if (error) {
    const raw = String(error.message || '');
    const mapFa = {
      AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
      INVALID_STORE_TYPE: 'نوع فروشگاه نامعتبر است.',
      INVALID_STORE_NAME: 'نام فروشگاه باید بین ۲ تا ۴۸ کاراکتر باشد.',
      INVALID_STORE_CATEGORY: 'لطفاً حوزه فروش را انتخاب کنید.',
      UNIT_REQUIRED: 'لطفاً یک واحد خالی انتخاب کنید.',
      UNIT_NOT_OWNED: 'این واحد متعلق به حساب شما نیست.',
      UNIT_NOT_VACANT: 'این واحد قبلاً برای کسب‌وکار دیگری ثبت شده است.',
      SHOP_UNIT_REQUIRED: 'برای فروشگاه معمولی باید یک واحد خالی در سازه شاپ داشته باشید.',
      GUN_SHOP_UNIT_REQUIRED: 'برای گان شاپ باید یک واحد خالی در سازه گان شاپ داشته باشید.',
      CAPITAL_REQUIREMENT_NOT_MET: 'موجودی حساب شما کمتر از حداقل ۵۰,۰۰۰ دلار سرمایه مورد نیاز است.',
      NOT_ENOUGH_CASH: 'موجودی حساب برای پرداخت هزینه مجوز کافی نیست.',
      WALLET_NOT_FOUND: 'کیف‌پول بازیکن در سرور یافت نشد.',
    };
    const matched = Object.keys(mapFa).find((k) => raw.includes(k));
    if (matched) return { ok: false, error: fa ? mapFa[matched] : matched };
    if (raw.toLowerCase().includes('could not find the function')) {
      return {
        ok: false,
        error: fa
          ? 'ثبت فروشگاه هنوز در سرور فعال نشده است (فایل 20261223093000_store_jobs_registration_v1.sql را روی Supabase اجرا کنید).'
          : 'Run migration 20261223093000_store_jobs_registration_v1.sql on Supabase first.',
      };
    }
    return { ok: false, error: raw };
  }

  return { ok: true, data };
}


