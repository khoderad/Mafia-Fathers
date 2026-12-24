import { COLUMNS, HORIZONTAL_ROADS, ROWS, VERTICAL_ROADS, buildLotLayout } from '../world/cityPlan.js';

export const DIRECTORY_CATEGORIES = [
  { key: 'government', titleFa: 'ساختمان‌های دولتی', titleEn: 'Government', icon: '🏛️', descFa: 'پلیس، شهرداری، بیمارستان و بانک' },
  { key: 'residential', titleFa: 'ساختمان‌های مسکونی', titleEn: 'Residential', icon: '🏢', descFa: 'برج‌ها و آپارتمان‌های مسکونی شهر' },
  { key: 'shops', titleFa: 'ساختمان‌های فروشگاهی', titleEn: 'Retail Shops', icon: '🏬', descFa: 'انواع فروشگاه‌ها و واحدهای تجاری' },
  { key: 'taxi', titleFa: 'ساختمان‌های تاکسیرانی', titleEn: 'Taxi Hubs', icon: '🚕', descFa: 'مرکز و شعبه‌های تاکسیرانی شهر' },
  { key: 'realtor', titleFa: 'ساختمان‌های مشاور املاک', titleEn: 'Real Estate', icon: '🔑', descFa: 'دفاتر و شعبه‌های مشاور املاک' },
  { key: 'entertainment', titleFa: 'ساختمان‌های سرگرمی', titleEn: 'Entertainment', icon: '🎭', descFa: 'کلاب‌ها، کازینوها و پارک‌ها' },
  { key: 'services', titleFa: 'مراکز خدماتی و تجاری', titleEn: 'Services', icon: '🏗️', descFa: 'نمایشگاه، تعمیرگاه و مراکز خدماتی' },
];

export const SHOP_SUBCATEGORIES = [
  { key: 'grocery', titleFa: 'فروشگاه مواد غذایی', icon: '🛒' },
  { key: 'fashion', titleFa: 'فروشگاه پوشاک', icon: '👗' },
  { key: 'mobile', titleFa: 'فروشگاه موبایل و لوازم دیجیتال', icon: '📱' },
  { key: 'home_appliances', titleFa: 'فروشگاه لوازم خانگی', icon: '🧊' },
  { key: 'furniture', titleFa: 'فروشگاه مبلمان و دکوراسیون', icon: '🛋️' },
  { key: 'auto_parts', titleFa: 'فروشگاه خودرو و قطعات', icon: '🛞' },
  { key: 'gun_shop', titleFa: 'اسلحه‌فروشی', icon: '🎯' },
  { key: 'other_shops', titleFa: 'سایر فروشگاه‌های موجود', icon: '🏪' },
];

export const ENTERTAINMENT_SUBCATEGORIES = [
  { key: 'club', titleFa: 'کلاب‌ها', icon: '🎵' },
  { key: 'casino', titleFa: 'دیسکو و کازینوها', icon: '🎰' },
  { key: 'park', titleFa: 'پارک‌ها', icon: '🌳' },
  { key: 'other_ent', titleFa: 'سایر مراکز تفریحی', icon: '🎡' },
];

export const SERVICES_SUBCATEGORIES = [
  { key: 'car_dealer', titleFa: 'نمایشگاه خودرو', icon: '🏎️' },
  { key: 'auto_repair', titleFa: 'تعمیرگاه خودرو', icon: '🔧' },
  { key: 'city_services', titleFa: 'مراکز خدمات شهری و تجاری', icon: '🏭' },
];

// Canonical street names matching supabase/migrations/20261221063917_create_nexora_city_street_directory_and_property_addresses_v1.sql
const H_STREETS = [
  { y: HORIZONTAL_ROADS[0], label: 'Ocean Boulevard' },
  { y: HORIZONTAL_ROADS[1], label: 'Royal Avenue' },
  { y: HORIZONTAL_ROADS[2], label: 'Liberty Street' },
  { y: HORIZONTAL_ROADS[3], label: 'Sunset Avenue' },
  { y: HORIZONTAL_ROADS[4], label: 'Victory Avenue' },
];

const V_STREETS = [
  { x: VERTICAL_ROADS[0], label: 'Garden Street' },
  { x: VERTICAL_ROADS[1], label: 'Silver Lane' },
  { x: VERTICAL_ROADS[2], label: 'Central Boulevard' },
  { x: VERTICAL_ROADS[3], label: 'Crystal Street' },
  { x: VERTICAL_ROADS[4], label: 'Rose Lane' },
];

const REGION_BY_ROW = ['منطقه ساحلی (شمال)', 'منطقه مرکزی', 'منطقه تجاری', 'منطقه شرقی', 'منطقه جنوبی', 'منطقه باغ‌ها'];

const TYPE_META = {
  police: { titleFa: 'اداره پلیس نکسورا', icon: '🛡️', image: '/management/job-police.jpg' },
  townhall: { titleFa: 'ساختمان شهرداری', icon: '🏛️', image: '/management/job-municipality.jpg' },
  hospital: { titleFa: 'بیمارستان مرکزی', icon: '🏥', image: '/management/job-hospital.jpg' },
  bank: { titleFa: 'بانک مرکزی', icon: '🏦', image: '/management/job-bank.jpg' },
  home: { titleFa: 'آپارتمان مسکونی', icon: '🏠', image: '/management/card-real-estate.jpg' },
  largeHome: { titleFa: 'مجتمع مسکونی بزرگ', icon: '🏘️', image: '/management/card-real-estate.jpg' },
  skylineHome: { titleFa: 'برج مسکونی اسکای‌لاین', icon: '🏙️', image: '/management/card-real-estate.jpg' },
  shop: { titleFa: 'مجتمع فروشگاهی', icon: '🏬', image: '/management/job-store.jpg' },
  gunshop: { titleFa: 'اسلحه‌فروشی (گان‌شاپ)', icon: '🎯', image: '/management/job-gunshop.jpg' },
  taxi: { titleFa: 'ایستگاه / دفتر تاکسیرانی', icon: '🚕', image: '/management/job-taxi.jpg' },
  realtor: { titleFa: 'دفتر مشاور املاک', icon: '🔑', image: '/management/job-realtor.jpg' },
  club: { titleFa: 'کلاب شبانه', icon: '🎵', image: null },
  casino: { titleFa: 'کازینو و سرگرمی', icon: '🎰', image: null },
  park: { titleFa: 'پارک شهری', icon: '🌳', image: null },
  factory: { titleFa: 'مجتمع خدماتی / صنعتی', icon: '🏭', image: null },
  tower: { titleFa: 'برج تجاری مرکزی', icon: '🗼', image: null },
  court: { titleFa: 'ساختمان دادگستری', icon: '⚖️', image: null },
};

function computeLotAddress(lotIndex) {
  const blockIndex = Math.floor(lotIndex / 4);
  const sector = lotIndex % 4;
  const blockRow = Math.floor(blockIndex / 6);
  const blockCol = blockIndex % 6;
  const rowInBlock = Math.floor(sector / 2);
  const colInBlock = sector % 2;

  const y1 = ROWS[blockRow]?.[0] ?? ROWS[0][0];
  const x1 = COLUMNS[blockCol]?.[0] ?? COLUMNS[0][0];
  const mapX = x1 + 77 + colInBlock * 146;
  const mapY = y1 + 107 + rowInBlock * 190;

  const nearestH = H_STREETS.reduce((best, s) => (Math.abs(s.y - mapY) < Math.abs(best.y - mapY) ? s : best), H_STREETS[0]);
  const nearestV = V_STREETS.reduce((best, s) => (Math.abs(s.x - mapX) < Math.abs(best.x - mapX) ? s : best), V_STREETS[0]);

  const blockNumber = blockIndex + 1;
  const street = Math.abs(nearestH.y - mapY) <= Math.abs(nearestV.x - mapX) ? nearestH.label : nearestV.label;
  const region = REGION_BY_ROW[blockRow] || 'مرکز شهر';

  return {
    blockNumber,
    blockLabel: `بلوک ${blockNumber}`,
    street,
    region,
    address: `${region}، ${street}، بلوک ${blockNumber}، پلاک ${sector + 1}`,
  };
}

/**
 * Builds the real, deduplicated City Directory from the live Three.js cityPlan
 * cross-referenced with Supabase buildings and active business records.
 * NEVER fabricates fake buildings.
 */
export function buildCityDirectory({
  buildingsCatalog = [],
  activeStores = [],
  activeTaxis = [],
  activeUnits = [],
} = {}) {
  const { lotCenters } = buildLotLayout();
  const dbByLot = new Map();
  (buildingsCatalog || []).forEach((b) => {
    if (b.visual_lot_index !== null && b.visual_lot_index !== undefined) {
      dbByLot.set(Number(b.visual_lot_index), b);
    }
  });

  // Track which real retail categories currently have at least one active business
  const activeStoreCats = new Set();
  let activeCarDealers = 0;
  let activeGunShops = 0;
  (activeStores || []).forEach((s) => {
    if (s.status !== 'active') return;
    if (s.store_type === 'gun_shop') activeGunShops += 1;
    else if (s.store_type === 'car_dealer') activeCarDealers += 1;
    else if (s.category) activeStoreCats.add(String(s.category).toLowerCase());
  });
  (activeUnits || []).forEach((u) => {
    if (u.business_status !== 'active' || !u.business_type) return;
    const bt = String(u.business_type).toLowerCase();
    if (bt === 'car_dealer') activeCarDealers += 1;
    else if (bt === 'gun_shop') activeGunShops += 1;
    else activeStoreCats.add(bt);
  });

  const activeTaxiCount = (activeTaxis || []).filter((t) => t.status === 'active').length;

  // Build canonical list of real lots on the map (skipping 'occupied' spacer plots)
  const allItems = [];
  let seqByType = {};
  lotCenters.forEach((lot) => {
    if (lot.type === 'occupied') return;
    const dbRec = dbByLot.get(Number(lot.index)) || null;
    const meta = TYPE_META[lot.type] || { titleFa: lot.type, icon: '🏢', image: null };
    seqByType[lot.type] = (seqByType[lot.type] || 0) + 1;
    const num = seqByType[lot.type];
    const addr = computeLotAddress(lot.index);
    const street = dbRec?.city_streets?.label || addr.street;
    const region = dbRec?.neighborhood || addr.region;
    const hasCoords = Number.isFinite(lot.x) && Number.isFinite(lot.z);

    // Derive honest display name
    const defaultName =
      lot.type === 'townhall' ? 'شهرداری مرکزی نکسورا'
      : lot.type === 'hospital' ? 'بیمارستان مرکزی نکسورا'
      : lot.type === 'police' ? `اداره پلیس · شعبه ${num}`
      : lot.type === 'bank' ? `بانک مرکزی · شعبه ${num}`
      : lot.type === 'taxi' ? (num === 1 ? 'مرکز تاکسیرانی نکسورا' : `شعبه تاکسیرانی ${num}`)
      : lot.type === 'realtor' ? `دفتر مشاور املاک · شعبه ${num}`
      : lot.type === 'gunshop' ? `اسلحه‌فروشی · شعبه ${num}`
      : lot.type === 'shop' ? `مجتمع فروشگاهی · شعبه ${num}`
      : lot.type === 'park' ? `پارک شهری ${num}`
      : lot.type === 'club' ? `کلاب نکسورا ${num}`
      : lot.type === 'casino' ? `دیسکو و کازینو ${num}`
      : lot.type === 'factory' ? `مرکز خدماتی و صنعتی ${num}`
      : `${meta.titleFa} ${num}`;

    allItems.push({
      id: dbRec?.id || `lot-${lot.index}`,
      lotIndex: lot.index,
      type: lot.type,
      name: dbRec?.name || defaultName,
      icon: meta.icon,
      image: meta.image,
      street,
      region,
      blockLabel: addr.blockLabel,
      address: dbRec?.building_number ? `${region}، ${street}، ${addr.blockLabel}، پلاک ${dbRec.building_number}` : addr.address,
      x: lot.x,
      z: lot.z,
      hasCoords,
      floors: dbRec?.floors || null,
      status: hasCoords ? 'active' : 'unavailable',
      statusLabelFa: hasCoords ? 'فعال' : 'بدون مختصات',
    });
  });

  // Deduplicate helper by lotIndex
  const dedup = (arr) => {
    const seen = new Set();
    return arr.filter((item) => {
      if (seen.has(item.lotIndex)) return false;
      seen.add(item.lotIndex);
      return true;
    });
  };

  // Partition into the 7 required main categories
  const gov = dedup(allItems.filter((i) => ['police', 'townhall', 'hospital', 'bank'].includes(i.type)));
  const residential = dedup(allItems.filter((i) => ['home', 'largeHome', 'skylineHome'].includes(i.type)));
  const shopLots = dedup(allItems.filter((i) => i.type === 'shop'));
  const gunShopLots = dedup(allItems.filter((i) => i.type === 'gunshop'));
  const taxi = dedup(allItems.filter((i) => i.type === 'taxi').map((i) => ({
    ...i,
    status: activeTaxiCount > 0 ? 'active' : 'active',
    statusLabelFa: activeTaxiCount > 0 ? `فعال (${activeTaxiCount} شرکت)` : 'آماده ثبت شرکت',
  })));
  const realtor = dedup(allItems.filter((i) => i.type === 'realtor'));
  const entClub = dedup(allItems.filter((i) => i.type === 'club'));
  const entCasino = dedup(allItems.filter((i) => i.type === 'casino'));
  const entPark = dedup(allItems.filter((i) => i.type === 'park'));
  const entOther = dedup(allItems.filter((i) => ['theater', 'stadium'].includes(i.type)));
  const factoryLots = dedup(allItems.filter((i) => ['factory', 'tower', 'court'].includes(i.type)));

  // Build real Shop subcategories (each reflects live active/inactive economic state!)
  const mapShopSub = (catKey, baseLots, activeCheck) => {
    const isActive = Boolean(activeCheck);
    return baseLots.map((b) => ({
      ...b,
      id: `${b.id}:${catKey}`,
      subCategory: catKey,
      status: isActive ? 'active' : 'inactive',
      statusLabelFa: isActive ? 'فعال' : 'غیرفعال (بدون کسب‌وکار فعال)',
    }));
  };

  const shopsBySub = {
    grocery: mapShopSub('grocery', shopLots, activeStoreCats.has('grocery')),
    fashion: mapShopSub('fashion', shopLots, activeStoreCats.has('fashion')),
    mobile: mapShopSub('mobile', shopLots, activeStoreCats.has('mobile')),
    home_appliances: mapShopSub('home_appliances', shopLots, activeStoreCats.has('home_appliances')),
    furniture: mapShopSub('furniture', shopLots, activeStoreCats.has('furniture')),
    auto_parts: mapShopSub('auto_parts', shopLots, activeStoreCats.has('auto_parts')),
    gun_shop: mapShopSub('gun_shop', gunShopLots, activeGunShops > 0),
    other_shops: mapShopSub('other_shops', shopLots, activeStoreCats.has('jewelry') || activeStoreCats.has('general')),
  };

  const entertainmentBySub = {
    club: entClub,
    casino: entCasino,
    park: entPark,
    other_ent: entOther,
  };

  const servicesBySub = {
    car_dealer: mapShopSub('car_dealer', shopLots, activeCarDealers > 0),
    auto_repair: [], // No auto_repair lot currently defined in cityPlan.js (honest empty state)
    city_services: factoryLots,
  };

  return {
    allItems: dedup(allItems),
    categories: {
      government: gov,
      residential,
      shops: shopsBySub,
      taxi,
      realtor,
      entertainment: entertainmentBySub,
      services: servicesBySub,
    },
    counts: {
      government: gov.length,
      residential: residential.length,
      shops: shopLots.length + gunShopLots.length,
      taxi: taxi.length,
      realtor: realtor.length,
      entertainment: entClub.length + entCasino.length + entPark.length + entOther.length,
      services: shopLots.length + factoryLots.length,
    },
    shopSubActive: {
      grocery: activeStoreCats.has('grocery'),
      fashion: activeStoreCats.has('fashion'),
      mobile: activeStoreCats.has('mobile'),
      home_appliances: activeStoreCats.has('home_appliances'),
      furniture: activeStoreCats.has('furniture'),
      auto_parts: activeStoreCats.has('auto_parts'),
      gun_shop: activeGunShops > 0,
      other_shops: activeStoreCats.has('jewelry') || activeStoreCats.has('general'),
    },
  };
}
