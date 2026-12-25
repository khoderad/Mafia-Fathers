import { supabase } from '../supabaseClient';

export const OWNER_EMAIL = 'mohammadvashan@gmail.com';

export function isOwnerEmailClientHint(user) {
  return Boolean(user?.email && user.email.trim().toLowerCase() === OWNER_EMAIL);
}

export async function pingPlayerPresence() {
  if (!supabase) return;
  try {
    const label = /mobile|iphone|android/i.test(navigator.userAgent || '') ? 'mobile' : 'desktop';
    await supabase.rpc('ping_player_presence_v1', { p_device_label: label });
  } catch {
    // Non-blocking heartbeat; presence failures must not block gameplay
  }
}

function mapAdminError(error, fa = true) {
  const raw = String(error?.message || error || '');
  const mapFa = {
    ADMIN_ACCESS_DENIED: 'دسترسی مدیریتی برای این حساب در سرور تأیید نشد.',
    SUPER_ADMIN_REQUIRED: 'این عملیات فقط مخصوص مالک اصلی (Super Admin) است.',
    OWNER_ADMIN_PROTECTED: 'حساب مالک اصلی قابل حذف یا محدودسازی نیست.',
    REASON_REQUIRED: 'ثبت دلیل برای این عملیات الزامی است.',
    DELTA_REQUIRED: 'مبلغ تغییر موجودی باید غیرصفر باشد.',
    INVALID_ACTION: 'عملیات درخواستی نامعتبر است.',
    INVALID_ROLE: 'نقش مدیریتی نامعتبر است.',
    USER_EMAIL_NOT_FOUND: 'کاربری با این ایمیل یافت نشد.',
    PLAYER_NOT_FOUND: 'بازیکن یافت نشد.',
    WALLET_NOT_FOUND: 'کیف‌پول بازیکن یافت نشد.',
    LOG_IS_IMMUTABLE: 'گزارش‌های ثبت‌شده غیرقابل ویرایش یا حذف هستند.',
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری شوید.',
  };
  const key = Object.keys(mapFa).find((k) => raw.includes(k));
  if (key) return fa ? mapFa[key] : key;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'عملیات مدیریتی موردنیاز از API دیتابیس در دسترس نیست؛ وضعیت RPCها، مجوزها و schema cache را بررسی کنید.'
      : 'Required admin RPC or table is unavailable through the API. Verify database permissions and the PostgREST schema cache.';
  }
  return raw || (fa ? 'خطای نامشخص در ارتباط با سرور' : 'Unknown server error');
}

export async function verifyAdminAccess() {
  if (!supabase) {
    return { authorized: false, missingMigration: false, reason: 'NO_SUPABASE' };
  }
  const { data, error } = await supabase.rpc('admin_verify_access_v1');
  if (error) {
    const msg = String(error.message || '').toLowerCase();
    const missing = msg.includes('could not find the function') || msg.includes('does not exist') || msg.includes('schema cache');
    if (missing) {
      // Fallback strictly to the already-deployed server-side is_city_admin() RPC.
      const legacy = await supabase.rpc('is_city_admin');
      if (!legacy.error && legacy.data === true) {
        const { data: userRes } = await supabase.auth.getUser();
        return {
          authorized: true,
          isSuperAdmin: true,
          isOwner: true,
          role: 'super_admin',
          permissions: { all: true },
          email: userRes?.user?.email || null,
          missingMigration: true,
          reason: 'LEGACY_ADMIN_RPC',
        };
      }
    }
    return { authorized: false, missingMigration: missing, reason: error.message };
  }
  return {
    authorized: Boolean(data?.authorized),
    isSuperAdmin: Boolean(data?.is_super_admin),
    isOwner: Boolean(data?.is_owner),
    role: data?.role || null,
    permissions: data?.permissions || {},
    email: data?.email || null,
    missingMigration: false,
    reason: data?.reason || null,
  };
}

export async function fetchDashboardStats() {
  if (!supabase) return { data: null, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_get_dashboard_stats_v1');
  if (!error && data) return { data, error: null };

  // Safe read-only fallback when the admin dashboard RPC is unavailable.
  const [pCnt, fCnt, uCnt, vCnt, wRows] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('families').select('id', { count: 'exact', head: true }),
    supabase.from('residential_units').select('id', { count: 'exact', head: true }).not('owner_id', 'is', null),
    supabase.from('player_vehicles').select('id', { count: 'exact', head: true }),
    supabase.from('player_wallets').select('balance').limit(1000),
  ]);
  const totalMoney = (wRows.data || []).reduce((s, r) => s + Number(r.balance || 0), 0);
  if (pCnt.error && fCnt.error && uCnt.error) {
    return { data: null, error: mapAdminError(error) };
  }
  return {
    data: {
      total_players: Number(pCnt.count || 0),
      online_players: 0,
      signups_today: 0,
      total_money: totalMoney,
      employed_players: 0,
      unemployed_players: Number(pCnt.count || 0),
      families_count: Number(fCnt.count || 0),
      owned_properties_count: Number(uCnt.count || 0),
      vehicles_count: Number(vCnt.count || 0),
      open_reports_count: 0,
      recent_logs: [],
      partial: true,
    },
    error: null,
  };
}

export async function searchAdminPlayers(query = '', limit = 40) {
  if (!supabase) return { players: [], error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_search_players_v1', {
    p_query: query,
    p_limit: limit,
  });
  if (!error && data) return { players: data.players || [], error: null };

  // Safe fallback against the existing profiles table when the admin search RPC is unavailable
  const clean = String(query || '').trim();
  let q = supabase.from('profiles').select('id,username,created_at').order('created_at', { ascending: false }).limit(limit);
  if (clean) q = q.ilike('username', `%${clean}%`);
  const fb = await q;
  if (fb.error) return { players: [], error: mapAdminError(error) };
  return {
    players: (fb.data || []).map((p) => ({
      id: p.id,
      username: p.username,
      full_name: null,
      bank_account_number: null,
      level: 1,
      is_banned: false,
      ban_until: null,
      created_at: p.created_at,
      is_online: false,
      wallet_balance: 0,
    })),
    error: null,
  };
}

export async function fetchAdminPlayerDetail(userId) {
  if (!supabase || !userId) return { detail: null, error: 'INVALID_USER' };
  const [profRes, degRes, certRes, histRes, walRes, txRes, propRes, vehRes, warnRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('player_degrees').select('degree_code,issued_at').eq('user_id', userId),
    supabase.from('player_certificates').select('*').eq('user_id', userId),
    supabase.from('player_job_history').select('*').eq('user_id', userId).order('started_at', { ascending: false }),
    supabase.from('player_wallets').select('balance,updated_at').eq('user_id', userId).maybeSingle(),
    supabase.from('wallet_transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
    supabase.from('residential_units').select('id,building_id,unit_number,floor_number,price,property_use').eq('owner_id', userId),
    supabase.from('player_vehicles').select('id,make_model,plate,base_price,condition_percent,status').eq('owner_id', userId),
    supabase.from('player_warnings').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
  ]);
  return {
    detail: {
      profile: profRes.data || null,
      degrees: degRes.error ? [] : (degRes.data || []),
      certificates: certRes.error ? [] : (certRes.data || []),
      jobHistory: histRes.error ? [] : (histRes.data || []),
      walletBalance: walRes.data?.balance ?? 0,
      transactions: txRes.error ? [] : (txRes.data || []),
      properties: propRes.error ? [] : (propRes.data || []),
      vehicles: vehRes.error ? [] : (vehRes.data || []),
      warnings: warnRes.error ? [] : (warnRes.data || []),
    },
    error: null,
  };
}

export async function moderatePlayer({ userId, action, reason, newLevel = null, banHours = null }) {
  if (!supabase) return { ok: false, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_moderate_player_v1', {
    p_target_user_id: userId,
    p_action: action,
    p_reason: reason,
    p_new_level: newLevel,
    p_ban_hours: banHours,
  });
  if (error) return { ok: false, error: mapAdminError(error) };
  return { ok: true, data };
}

export async function adjustPlayerWallet({ userId, delta, reason }) {
  if (!supabase) return { ok: false, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_adjust_wallet_v1', {
    p_target_user_id: userId,
    p_delta: Number(delta),
    p_reason: reason,
  });
  if (error) return { ok: false, error: mapAdminError(error) };
  return { ok: true, data };
}

export async function fetchEconomyAnalytics(range = '7d') {
  if (!supabase) return { data: null, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_get_economy_analytics_v1', { p_range: range });
  if (error) return { data: null, error: mapAdminError(error) };
  return { data, error: null };
}

export async function fetchGameLogs({ eventType = '', search = '', dateFrom = null, dateTo = null, page = 1, pageSize = 25 }) {
  if (!supabase) return { rows: [], total: 0, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_get_game_logs_v1', {
    p_event_type: eventType || null,
    p_search: search || null,
    p_date_from: dateFrom || null,
    p_date_to: dateTo || null,
    p_page: page,
    p_page_size: pageSize,
  });
  if (error) return { rows: [], total: 0, error: mapAdminError(error) };
  return {
    rows: data?.rows || [],
    total: Number(data?.total || 0),
    page: Number(data?.page || 1),
    pageSize: Number(data?.page_size || pageSize),
    serverTime: data?.server_time || null,
    error: null,
  };
}

export async function fetchAuditLogs(limit = 40) {
  if (!supabase) return { rows: [], error: 'NO_SUPABASE' };
  const { data, error } = await supabase
    .from('admin_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return { rows: [], error: mapAdminError(error) };
  return { rows: data || [], error: null };
}

export async function fetchAdminCollection(table, select = '*', { orderBy = 'created_at', ascending = false, limit = 50 } = {}) {
  if (!supabase) return { rows: [], error: 'NO_SUPABASE' };
  let q = supabase.from(table).select(select).limit(limit);
  if (orderBy) q = q.order(orderBy, { ascending });
  const { data, error } = await q;
  if (error) return { rows: [], error: mapAdminError(error) };
  return { rows: data || [], error: null };
}

export async function fetchSystemSettings() {
  if (!supabase) return { settings: null, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.from('game_system_settings').select('*').eq('singleton', true).maybeSingle();
  if (error) return { settings: null, error: mapAdminError(error) };
  return { settings: data, error: null };
}

export async function updateSystemSettings(patch, reason) {
  if (!supabase) return { ok: false, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_update_system_settings_v1', {
    p_patch: patch,
    p_reason: reason,
  });
  if (error) return { ok: false, error: mapAdminError(error) };
  return { ok: true, settings: data?.settings || null };
}

export async function manageAdminMember({ email, role, permissions = {}, active = true, reason = '' }) {
  if (!supabase) return { ok: false, error: 'NO_SUPABASE' };
  const { data, error } = await supabase.rpc('admin_manage_member_v1', {
    p_target_email: email,
    p_role: role,
    p_permissions: permissions,
    p_active: active,
    p_reason: reason,
  });
  if (error) return { ok: false, error: mapAdminError(error) };
  return { ok: true, data };
}

export async function fetchLiveMapOverview() {
  if (!supabase) return { buildings: [], units: [], error: 'NO_SUPABASE' };
  const [bRes, uRes] = await Promise.all([
    supabase.from('residential_buildings').select('id,name,building_type,floors,neighborhood,visual_lot_index,building_number').limit(100),
    supabase.from('residential_units').select('id,building_id,unit_number,floor_number,owner_id,price,property_use').limit(300),
  ]);
  return {
    buildings: bRes.error ? [] : (bRes.data || []),
    units: uRes.error ? [] : (uRes.data || []),
    error: bRes.error ? mapAdminError(bRes.error) : null,
  };
}
