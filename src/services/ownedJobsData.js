import { supabase } from '../supabaseClient';

function reqId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// ============================================================================
// Random Persian Task Catalogs & Level Definitions
// ============================================================================
export const OWNED_JOB_XP_RULES = [
  { level: 1, taskXp: 25, maxXp: 250, previousMaxXp: 0 },
  { level: 2, taskXp: 35, maxXp: 550, previousMaxXp: 250 },
  { level: 3, taskXp: 40, maxXp: 800, previousMaxXp: 550 },
];

export function getOwnedJobXpProgress(level, totalXp) {
  const safeLevel = Math.min(3, Math.max(1, Number(level) || 1));
  const rule = OWNED_JOB_XP_RULES[safeLevel - 1];
  const xp = Math.min(rule.maxXp, Math.max(0, Number(totalXp) || 0));
  const levelXp = Math.max(0, xp - rule.previousMaxXp);
  const requiredXp = rule.maxXp - rule.previousMaxXp;
  return {
    ...rule,
    xp,
    levelXp,
    requiredXp,
    percent: Math.min(100, Math.round((levelXp / requiredXp) * 100)),
  };
}

export const OWNED_JOB_META = {
  police: {
    key: 'police',
    titleFa: 'پلیس',
    category: 'government',
    image: '/management/job-police.jpg',
    cooldownHours: 6,
    closedAtNight: false,
    levels: [
      { level: 1, title: 'مأمور گشت شهری', detail: 'گشت‌زنی در محله‌ها، ثبت گزارش و کنترل ترافیک.' },
      { level: 2, title: 'کارآگاه جنایی', detail: 'بررسی پرونده‌های سرقت و بازجویی متهمان.' },
      { level: 3, title: 'فرمانده عملیات ویژه', detail: 'مدیریت عملیات دستگیری باندهای بزرگ و امنیت شهر.' },
    ],
    tasks: [
      { key: 'patrol', title: 'گشت‌زنی شبانه در خیابان سان‌ست و ثبت گزارش امنیتی', reward: 800, risk: 0 },
      { key: 'checkpoint', title: 'بازرسی خودروهای مشکوک در ورودی بندر نکسورا', reward: 800, risk: 0 },
      { key: 'report', title: 'تنظیم پرونده شکایت شهروندی و ارسال به دادگاه', reward: 800, risk: 0 },
      { key: 'escort', title: 'همراهی امنیتی خودروی حمل وجه بانک مرکزی', reward: 800, risk: 0 },
    ],
  },
  municipal: {
    key: 'municipal',
    titleFa: 'شهرداری',
    category: 'government',
    image: '/management/job-municipality.jpg',
    cooldownHours: 6,
    closedAtNight: true,
    levels: [
      { level: 1, title: 'کارشناس خدمات شهری', detail: 'بررسی وضعیت پارک‌ها، روشنایی و نظافت معابر.' },
      { level: 2, title: 'ناظر پروانه و املاک', detail: 'صادر کردن مجوزهای ساختمانی و کسب‌وکار.' },
      { level: 3, title: 'معاون برنامه‌ریزی شهر', detail: 'تأیید پروژه‌های بزرگ شهری و مدیریت بودجه.' },
    ],
    tasks: [
      { key: 'park_check', title: 'بازدید از روشنایی و فضای سبز پارک مرکزی', reward: 900, risk: 0 },
      { key: 'permit', title: 'بررسی مدارک صدور پروانه فروشگاه جدید', reward: 900, risk: 0 },
      { key: 'road_audit', title: 'ثبت گزارش ترمیم آسفالت خیابان‌های اصلی', reward: 900, risk: 0 },
      { key: 'zoning', title: 'به‌روزرسانی نقشه کاربری زمین‌های منطقه تجاری', reward: 900, risk: 0 },
    ],
  },
  bank: {
    key: 'bank',
    titleFa: 'بانک',
    category: 'government',
    image: '/management/job-bank.jpg',
    cooldownHours: 6,
    closedAtNight: true,
    levels: [
      { level: 1, title: 'تحویل‌دار شعبه', detail: 'انجام حواله‌ها، افتتاح حساب و بررسی موجودی مشتریان.' },
      { level: 2, title: 'کارشناس اعتبار و وام', detail: 'ارزیابی وثیقه‌ها و تنظیم قراردادهای تسهیلات.' },
      { level: 3, title: 'مدیر ارشد شعبه', detail: 'نظارت بر تراکنش‌های کلان و امنیت خزانه.' },
    ],
    tasks: [
      { key: 'audit', title: 'تطبیق حساب‌های روزانه و بستن دفاتر صندوق', reward: 700, risk: 0 },
      { key: 'loan_review', title: 'بررسی پرونده وام مسکن و ارزش‌گذاری وثیقه', reward: 700, risk: 0 },
      { key: 'transfer_chk', title: 'تأیید صحت انتقال‌های بین‌بانکی مشتریان ویژه', reward: 700, risk: 0 },
      { key: 'vault_chk', title: 'بازبینی گزارش امنیتی خزانه مرکزی بانک', reward: 700, risk: 0 },
    ],
  },
  hospital: {
    key: 'hospital',
    titleFa: 'بیمارستان',
    category: 'government',
    image: '/management/job-hospital.jpg',
    cooldownHours: 6,
    closedAtNight: false,
    levels: [
      { level: 1, title: 'پرستار بخش عمومی', detail: 'پذیرش بیماران و انجام مراقبت‌های اولیه.' },
      { level: 2, title: 'متخصص اورژانس', detail: 'مدیریت موارد اضطراری و عملیات امداد سریع.' },
      { level: 3, title: 'سرپرست بخش درمان', detail: 'هدایت تیم پزشکی و تنظیم شیفت‌های بیمارستان.' },
    ],
    tasks: [
      { key: 'triage', title: 'معاینه و تریاژ بیماران بخش اورژانس', reward: 800, risk: 0 },
      { key: 'inventory', title: 'کنترل موجودی داروهای ضروری اتاق درمان', reward: 800, risk: 0 },
      { key: 'rounds', title: 'سرکشی به بیماران بستری و ثبت علائم حیاتی', reward: 800, risk: 0 },
    ],
  },
  thief: {
    key: 'thief',
    titleFa: 'سارق',
    category: 'illegal',
    image: '/management/job-thief.jpg',
    cooldownHours: 6,
    closedAtNight: false,
    levels: [
      { level: 1, title: 'جیب‌بر', detail: 'سرقت‌های سریع شهری با ریسک پایین‌تر (پاداش ۱۵۰ دلار).' },
      { level: 2, title: 'سرقت از خانه', detail: 'نفوذ به خانه‌های مسکونی (پاداش تا ۵٬۰۰۰ دلار).' },
      { level: 3, title: 'سرقت از بانک', detail: 'نیازمند اسلحه، خودرو و حداقل ۲ سارق دیگر در فمیلی (دکمه سرقت گروهی).' },
    ],
    tasks: [
      { key: 'pickpocket', minLevel: 1, title: 'جیب‌بری در ایستگاه مرکزی شهر', reward: 150, risk: 20 },
      { key: 'house_rob', minLevel: 2, title: 'سرقت شبانه از ویلای منطقه شمالی', reward: 3500, risk: 40 },
      { key: 'bank_heist', minLevel: 3, title: 'سرقت از خزانه شعبه اصلی بانک', reward: 18000, risk: 70 },
    ],
  },
  arms_dealer: {
    key: 'arms_dealer',
    titleFa: 'فروش اسلحه',
    category: 'illegal',
    image: '/management/job-arms.jpg',
    cooldownHours: 6,
    closedAtNight: false,
    levels: [
      { level: 1, title: 'فروش سلاح سرد', detail: 'تأمین و فروش سلاح‌های سرد در بازار زیرزمینی.' },
      { level: 2, title: 'فروش سلاح گرم', detail: 'پخش سلاح گرم به مشتریان مطمئن شهر.' },
      { level: 3, title: 'صادرات اسلحه', detail: 'ارسال محموله‌های بزرگ از طریق اسکله بندر.' },
    ],
    tasks: [
      { key: 'cold_sale', minLevel: 1, title: 'فروش تکی سلاح سرد به مشتری محلی', reward: 1500, risk: 20 },
      { key: 'firearm_sale', minLevel: 2, title: 'پخش سلاح گرم در انبار بندرگاه', reward: 15000, risk: 40 },
      { key: 'export', minLevel: 3, title: 'صادرات محموله اسلحه با کشتی باری', reward: 30000, risk: 50 },
    ],
  },
  drug_smuggler: {
    key: 'drug_smuggler',
    titleFa: 'فروش مواد مخدر',
    category: 'illegal',
    image: '/management/job-drugs.jpg',
    cooldownHours: 12,
    closedAtNight: false,
    levels: [
      { level: 1, title: 'فروش جزئی', detail: 'تحویل سفارش‌های خرد هر ۱۲ ساعت یک‌بار.' },
      { level: 2, title: 'فروش عمده', detail: 'پخش بسته‌های عمده در سطح مناطق شهر.' },
      { level: 3, title: 'صادرات', detail: 'ارسال محموله‌های کلان از شبکه مخفی.' },
    ],
    tasks: [
      { key: 'retail', minLevel: 1, title: 'فروش جزئی در محله قدیمی شهر', reward: 500, risk: 20 },
      { key: 'wholesale', minLevel: 2, title: 'فروش عمده و تحویل به رابط شهری', reward: 5000, risk: 30 },
      { key: 'export_lab', minLevel: 3, title: 'صادرات محموله آزمایشگاهی با ریسک پایین', reward: 25000, risk: 10 },
    ],
  },
};

export const STORE_WHOLESALE_CATALOG = {
  jewelry: [
    { key: 'j_ring', name: 'انگشتر طلای ۱۸ عیار', price: 900, icon: '💍' },
    { key: 'j_neck', name: 'گردنبند زمرد', price: 2100, icon: '📿' },
    { key: 'j_watch', name: 'ساعت کلاسیک لوکس', price: 3400, icon: '⌚' },
    { key: 'j_brac', name: 'دستبند نقره ایتالیایی', price: 650, icon: '✨' },
  ],
  mobile: [
    { key: 'm_flag', name: 'گوشی پرچم‌دار نکسورا', price: 1100, icon: '📱' },
    { key: 'm_watch', name: 'ساعت هوشمند سری ۹', price: 420, icon: '⌚' },
    { key: 'm_buds', name: 'هدفون بی‌سیم نویزکنسل', price: 240, icon: '🎧' },
    { key: 'm_case', name: 'پک محافظ و شارژر سریع', price: 95, icon: '🔌' },
  ],
  fashion: [
    { key: 'f_suit', name: 'کت‌وشلوار رسمی کلاسیک', price: 520, icon: '🤵' },
    { key: 'f_jacket', name: 'کاپشن چرم شهری', price: 380, icon: '🧥' },
    { key: 'f_shoes', name: 'کفش چرم دست‌دوز', price: 290, icon: '👞' },
    { key: 'f_bag', name: 'کیف دستی برند', price: 610, icon: '👜' },
  ],
  auto_parts: [
    { key: 'a_tire', name: 'ست لاستیک اسپرت', price: 480, icon: '🛞' },
    { key: 'a_oil', name: 'روغن موتور تمام‌سنتتیک', price: 110, icon: '🛢️' },
    { key: 'a_bat', name: 'باتری اتمی پرقدرت', price: 210, icon: '🔋' },
    { key: 'a_turbo', name: 'کیت تقویت توربو', price: 1450, icon: '⚙️' },
  ],
  grocery: [
    { key: 'g_pack', name: 'بسته پروتئین و لبنیات', price: 65, icon: '🥛' },
    { key: 'g_coffee', name: 'دانه قهوه برشته‌شده', price: 48, icon: '☕' },
    { key: 'g_fruit', name: 'سبد میوه تازه فصل', price: 55, icon: '🍎' },
    { key: 'g_oil', name: 'پک کالاهای اساسی خانوار', price: 140, icon: '🛒' },
  ],
};

export const CAR_DEALER_CATALOG = [
  { key: 'c_eco_1', name: 'سدان شهری کومپکت', tier: 'اقتصادی', price: 9500, icon: '🚗' },
  { key: 'c_eco_2', name: 'هاچ‌بک کم‌مصرف نکسورا', tier: 'اقتصادی', price: 12000, icon: '🚙' },
  { key: 'c_mid_1', name: 'کراس‌اوور خانوادگی', tier: 'مناسب', price: 26000, icon: '🚐' },
  { key: 'c_mid_2', name: 'سدان توربو اسپرت', tier: 'مناسب', price: 32000, icon: '🚘' },
  { key: 'c_lux_1', name: 'کوپه لاکچری GT', tier: 'لاکچری', price: 68000, icon: '🏎️' },
  { key: 'c_lux_2', name: 'شاسی‌بلند VIP کلاس', tier: 'لاکچری', price: 82000, icon: '🚙' },
  { key: 'c_sup_1', name: 'هایپرکار کربن نکسورا', tier: 'سوپر لاکچری', price: 185000, icon: '🏎️' },
  { key: 'c_sup_2', name: 'لیموزین تشریفاتی طلایی', tier: 'سوپر لاکچری', price: 220000, icon: '🚘' },
];

export const GUN_SHOP_CATALOG = [
  { key: 'w_knife', name: 'چاقوی تاکتیکال', kind: 'cold', price: 450, icon: '🗡️' },
  { key: 'w_bat', name: 'باتوم فلزی دفاعی', kind: 'cold', price: 320, icon: '🏏' },
  { key: 'w_pistol', name: 'کلت کمری ۹ میلی‌متری', kind: 'firearm', price: 2400, icon: '🔫' },
  { key: 'w_smg', name: 'مسلسل سبک شهری', kind: 'firearm', price: 6200, icon: '🔫' },
];

// Black market weapons: 200%–300% more expensive than Gun Shop, reduce heist arrest risk to 1/3!
export const BLACK_MARKET_CATALOG = GUN_SHOP_CATALOG.map((w, i) => ({
  ...w,
  key: `bm_${w.key}`,
  name: `${w.name} (بازار سیاه)`,
  price: Math.round(w.price * (2.2 + (i % 3) * 0.35)),
  source: 'black_market',
}));

export function formatRemainingCountdown(targetIso) {
  if (!targetIso) return '';
  const ms = new Date(targetIso).getTime() - Date.now();
  if (ms <= 0) return '';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function isNexoraNightNow() {
  try {
    const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', hour: '2-digit', hour12: false }).format(new Date()));
    return h >= 19 || h < 6;
  } catch {
    return false;
  }
}

export function getArrestDaysRemaining(careerState) {
  if (!careerState?.criminal_record) return 0;
  if (!careerState?.last_arrested_at) return 30;
  const end = new Date(careerState.last_arrested_at).getTime() + 30 * 86400000;
  const left = Math.ceil((end - Date.now()) / 86400000);
  return Math.max(0, left);
}

export async function loadOwnedJobsBundle(userId) {
  if (!supabase || !userId) {
    return {
      jobs: [],
      totalJobCount: 0,
      hasGovJob: false,
      hasIllegalJob: false,
      arrestDaysLeft: 0,
      isNight: isNexoraNightNow(),
      ncCoins: 0,
      walletBalance: 0,
      familyId: null,
      familyTaxiSynergy: false,
      hasDrivingLicense: false,
      ownedVehicles: [],
      activeGroupHeists: [],
      taskStates: {},
      weapons: [],
      taxiFleet: [],
      employees: [],
      inventories: [],
    };
  }
  const [
    careerRes, storesRes, taxiRes, illegalRes, realtorRes,
    tasksRes, weapRes, fleetRes, empRes, invRes,
    walletRes, vehiclesRes, certRes, famRes,
  ] = await Promise.all([
    supabase.from('player_career_state').select('career_id,career_rank,criminal_record,last_arrested_at').eq('user_id', userId).maybeSingle(),
    supabase.from('player_store_jobs').select('*').eq('user_id', userId).eq('status', 'active').order('created_at', { ascending: true }),
    supabase.from('player_taxi_companies').select('*').eq('user_id', userId).eq('status', 'active').order('created_at', { ascending: true }),
    supabase.from('player_illegal_jobs').select('*').eq('user_id', userId).eq('status', 'active').maybeSingle(),
    supabase.from('player_realtors').select('*').eq('user_id', userId).eq('status', 'active').maybeSingle(),
    supabase.from('player_job_task_state').select('*').eq('user_id', userId),
    supabase.from('player_weapons').select('*').eq('owner_id', userId).gt('uses_remaining', 0).order('created_at', { ascending: false }),
    supabase.from('taxi_managed_vehicles').select('*').eq('owner_id', userId).neq('status', 'sold').order('joined_at', { ascending: false }),
    supabase.from('store_employees').select('*').eq('store_owner_id', userId).eq('status', 'active').order('hired_at', { ascending: true }),
    supabase.from('shop_inventory').select('*').eq('owner_id', userId).order('updated_at', { ascending: false }),
    supabase.from('player_wallets').select('balance,nc_coins').eq('user_id', userId).maybeSingle(),
    supabase.from('player_vehicles').select('id,make_model,plate,base_price,status').eq('owner_id', userId),
    supabase.from('player_certificates').select('certificate_name,is_valid').eq('user_id', userId).eq('is_valid', true),
    supabase.from('family_memberships').select('family_id').eq('user_id', userId).maybeSingle(),
  ]);

  const familyId = famRes.data?.family_id || null;
  let familyTaxiSynergy = false;
  let activeGroupHeists = [];
  if (familyId) {
    const [heistRes, famMembersRes] = await Promise.all([
      supabase.from('group_heists').select('*').eq('family_id', familyId).eq('status', 'recruiting').order('created_at', { ascending: false }).limit(5),
      supabase.from('family_memberships').select('user_id').eq('family_id', familyId),
    ]);
    activeGroupHeists = heistRes.data || [];
    const peerIds = (famMembersRes.data || []).map((m) => m.user_id).filter((id) => id && id !== userId);
    if (peerIds.length) {
      const { data: taxiPeers } = await supabase
        .from('player_taxi_companies')
        .select('id')
        .in('user_id', peerIds)
        .eq('status', 'active')
        .limit(1);
      familyTaxiSynergy = Boolean(taxiPeers?.length);
    }
  }

  const jobs = [];
  const hasGovJob = Boolean(careerRes.data?.career_id && ['police', 'municipal', 'bank', 'hospital'].includes(careerRes.data.career_id));
  if (hasGovJob) {
    const key = careerRes.data.career_id;
    jobs.push({ id: `gov:${key}`, kind: 'government', key, label: OWNED_JOB_META[key]?.titleFa || key, rank: careerRes.data.career_rank || 1 });
  }
  const hasIllegalJob = Boolean(illegalRes.data?.job_type && OWNED_JOB_META[illegalRes.data.job_type]);
  if (hasIllegalJob) {
    const key = illegalRes.data.job_type;
    jobs.push({ id: `illegal:${key}`, kind: 'illegal', key, label: OWNED_JOB_META[key]?.titleFa || key, rank: illegalRes.data.job_level || 1 });
  }
  if (storesRes.data?.length) {
    storesRes.data.forEach((s) => {
      const kind = s.store_type === 'gun_shop'
        ? 'gun_shop'
        : s.store_type === 'car_dealer'
          ? 'car_dealer'
          : 'regular_store';
      const fallbackLabel = s.store_type === 'gun_shop'
        ? 'گان شاپ'
        : s.store_type === 'car_dealer'
          ? 'نمایشگاه خودرو'
          : 'فروشگاه';
      jobs.push({
        id: `store:${s.id}`,
        kind,
        key: s.store_type,
        label: s.store_name || fallbackLabel,
        store: s,
      });
    });
  }
  if (taxiRes.data?.length) {
    const t = taxiRes.data[0];
    jobs.push({ id: `taxi:${t.id}`, kind: 'taxi', key: 'taxi', label: t.company_name || 'تاکسیرانی', company: t });
  }
  if (realtorRes.data) {
    jobs.push({ id: 'realtor:main', kind: 'realtor', key: 'realtor', label: 'مشاور املاک', realtor: realtorRes.data });
  }

  const taskStates = {};
  (tasksRes.data || []).forEach((t) => { taskStates[t.job_key] = t; });

  const hasDrivingLicense = Boolean((certRes.data || []).some((c) => {
    const name = String(c.certificate_name || '').toLowerCase();
    return name.includes('driv') || name.includes('رانندگی') || name.includes('گواهینامه');
  }));

  return {
    jobs: jobs.slice(0, 2),
    totalJobCount: jobs.length,
    hasGovJob,
    hasIllegalJob,
    arrestDaysLeft: getArrestDaysRemaining(careerRes.data),
    isNight: isNexoraNightNow(),
    ncCoins: Number(walletRes.data?.nc_coins || 0),
    walletBalance: Number(walletRes.data?.balance || 0),
    familyId,
    familyTaxiSynergy,
    hasDrivingLicense,
    ownedVehicles: vehiclesRes.data || [],
    activeGroupHeists,
    careerState: careerRes.data || null,
    taskStates,
    weapons: weapRes.data || [],
    taxiFleet: fleetRes.data || [],
    employees: empRes.data || [],
    inventories: invRes.data || [],
  };
}

function mapErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    CLOSED_AT_NIGHT: 'بانک و شهرداری در ساعات شب تعطیل هستند. برای انتقال پول از همراه بانک استفاده کنید.',
    TASK_COOLDOWN_ACTIVE: 'این شغل در حال استراحت (کول‌داون) است؛ لطفاً تا پایان تایمر صبر کنید.',
    NOT_ENOUGH_NC_COINS: 'موجودی NC Coin شما برای رفع سوءپیشینه کافی نیست.',
    NOT_ENOUGH_CASH: 'موجودی حساب بانکی شما کافی نیست.',
    PRICE_OUT_OF_RANGE: 'قیمت فروش باید حداقل برابر قیمت خرید و حداکثر ۲۰٪ بیشتر از آن باشد.',
    DRIVING_LICENSE_REQUIRED: 'برای خرید خودرو داشتن گواهینامه رانندگی معتبر الزامی است.',
    FAMILY_REQUIRED: 'برای سرقت گروهی از بانک باید عضو یک فمیلی باشید.',
    VEHICLE_REQUIRED: 'برای سرقت از بانک حداقل به یک خودرو نیاز دارید.',
    WEAPON_REQUIRED: 'برای سرقت از بانک حداقل به یک اسلحه فعال (دارای مصرف باقی‌مانده) نیاز دارید.',
    NEED_TWO_FAMILY_THIEVES: 'برای سرقت گروهی حداقل ۲ سارق دیگر در فمیلی شما لازم است.',
    VEHICLE_BROKEN_REPAIR_REQUIRED: 'این خودرو خراب شده است؛ ابتدا دو برابر هزینه سرویس را برای تعمیر پرداخت کنید.',
    VEHICLE_REPAIRING: 'این خودرو در حال تعمیر است (۶ ساعت پس از پرداخت فعال می‌شود).',
    THIEF_JOB_REQUIRED: 'برای پیوستن به سرقت گروهی باید شغل فعال سارق داشته باشید.',
    HEIST_NOT_ACTIVE: 'این سرقت گروهی دیگر فعال نیست.',
    RECIPIENT_NOT_FOUND: 'بازیکن مقصد با این نام کاربری یافت نشد.',
    CANNOT_TRANSFER_TO_SELF: 'نمی‌توانید به حساب خودتان پول منتقل کنید.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'عملیات شغل‌های فعال در سرور در دسترس نیست؛ نسخه و دسترسی توابع دیتابیس باید بررسی شود.'
      : 'Owned-job server operations are unavailable. Verify the deployed database RPC version and permissions.';
  }
  return raw;
}

export async function clearCriminalRecordWithNC() {
  const { data, error } = await supabase.rpc('clear_criminal_record_nc_v1', { p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function runOwnedJobTask({ jobKey, taskKey, reward, risk }) {
  const { data, error } = await supabase.rpc('complete_owned_job_task_v1', {
    p_job_key: jobKey, p_task_key: taskKey, p_reward: reward, p_risk_percent: risk, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function buyWholesaleItem({ shopType, shopRef, itemKey, itemName, category, unitCost, qty }) {
  const { data, error } = await supabase.rpc('shop_buy_wholesale_v1', {
    p_shop_type: shopType, p_shop_ref: shopRef || 'default', p_item_key: itemKey, p_item_name: itemName,
    p_category: category || 'general', p_unit_cost: unitCost, p_qty: qty, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function updateShowcasePrice(itemId, newPrice) {
  const { data, error } = await supabase.rpc('shop_update_price_v1', { p_item_id: itemId, p_new_price: newPrice });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function removeShowcaseItem(itemId) {
  const { data, error } = await supabase.rpc('shop_remove_item_v1', { p_item_id: itemId });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function actOnStoreEmployee(employeeId, action) {
  const { data, error } = await supabase.rpc('store_employee_action_v1', {
    p_employee_id: employeeId, p_action: action, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function buyPlayerWeapon({ key, name, kind, source, price }) {
  const { data, error } = await supabase.rpc('buy_player_weapon_v1', {
    p_weapon_key: key, p_weapon_name: name, p_weapon_kind: kind, p_source: source, p_price: price, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function addTaxiManagedVehicle(vehicleId) {
  const { data, error } = await supabase.rpc('taxi_add_vehicle_v1', { p_vehicle_id: vehicleId });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function toggleTaxiVehicle(taxiVehicleId, isActive) {
  const { data, error } = await supabase.rpc('taxi_toggle_vehicle_v1', {
    p_taxi_vehicle_id: taxiVehicleId, p_is_active: isActive,
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function withdrawTaxiEarnings() {
  const { data, error } = await supabase.rpc('taxi_withdraw_earnings_v1', { p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function payTaxiService(taxiVehicleId, payAll = false) {
  const { data, error } = await supabase.rpc('taxi_service_payment_v1', {
    p_taxi_vehicle_id: taxiVehicleId || null, p_pay_all: payAll, p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function sellTaxiVehicle(taxiVehicleId) {
  const { data, error } = await supabase.rpc('taxi_sell_vehicle_v1', { p_taxi_vehicle_id: taxiVehicleId, p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function sendMobileBankTransfer(recipientUsername, amount) {
  const { data, error } = await supabase.rpc('p2p_mobile_transfer_v1', {
    p_recipient_username: recipientUsername, p_amount: Number(amount), p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function startGroupBankHeist() {
  const { data, error } = await supabase.rpc('start_group_bank_heist_v1', { p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

export async function joinGroupBankHeist(heistId) {
  const { data, error } = await supabase.rpc('join_group_bank_heist_v1', { p_heist_id: heistId, p_request_id: reqId() });
  return error ? { ok: false, error: mapErr(error) } : { ok: true, data };
}

