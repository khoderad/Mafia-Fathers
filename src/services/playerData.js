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
