import { supabase } from '../supabaseClient';

export function formatCooldownRemaining(isoUntil, fa = true) {
  if (!isoUntil) return '';
  const ms = Math.max(0, new Date(isoUntil).getTime() - Date.now());
  if (ms <= 0) return '';
  const totalMins = Math.ceil(ms / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (fa) {
    const f = new Intl.NumberFormat('fa-IR');
    return hours > 0 ? `${f.format(hours)} ساعت و ${f.format(mins)} دقیقه` : `${f.format(mins)} دقیقه`;
  }
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

function mapSocialErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    ALREADY_IN_FAMILY: 'شما هم‌اکنون عضو یک فمیلی فعال هستید.',
    FAMILY_NOT_FOUND: 'این فمیلی فعال نیست یا یافت نشد.',
    FAMILY_FULL: 'ظرفیت اعضای این فمیلی تکمیل شده است.',
    REQUEST_ALREADY_PENDING: 'شما یک درخواست در انتظار بررسی برای این فمیلی دارید.',
    REQUEST_COOLDOWN_24H: 'درخواست قبلی شما رد شده است؛ ارسال مجدد تا ۲۴ ساعت مجاز نیست.',
    REQUEST_NOT_FOUND: 'درخواست موردنظر یافت نشد.',
    REQUEST_NOT_PENDING: 'این درخواست دیگر در انتظار بررسی نیست.',
    REQUEST_ALREADY_REVIEWED: 'این درخواست قبلاً بررسی شده است.',
    FORBIDDEN_REVIEW: 'فقط رهبر، مشاور و عضو رسمی فمیلی اجازه بررسی درخواست‌ها را دارند.',
    PLAYER_IN_ANOTHER_FAMILY: 'این بازیکن هم‌اکنون به فمیلی دیگری پیوسته است.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'عملیات مرکز اجتماعی شهر در سرور در دسترس نیست؛ نسخه و دسترسی توابع دیتابیس باید بررسی شود.'
      : 'Social hub server operations are unavailable. Verify the deployed database RPC version and permissions.';
  }
  return raw;
}

export async function listFamiliesDirectory({ search = '', illegalOnly = false } = {}, fa = true) {
  if (!supabase) return { ok: false, error: 'Supabase unavailable', data: [] };
  const { data, error } = await supabase.rpc('list_families_directory_v1', {
    p_search: String(search || '').trim(),
    p_illegal_only: Boolean(illegalOnly),
  });
  if (error) return { ok: false, error: mapSocialErr(error, fa), data: [] };
  return { ok: true, data: Array.isArray(data) ? data : [] };
}

export async function requestJoinFamily(familyId, fa = true) {
  const { data, error } = await supabase.rpc('request_join_family_v1', { p_family_id: familyId });
  return error ? { ok: false, error: mapSocialErr(error, fa) } : { ok: true, data };
}

export async function cancelFamilyJoinRequest(requestId, fa = true) {
  const { data, error } = await supabase.rpc('cancel_family_join_request_v1', { p_request_id: requestId });
  return error ? { ok: false, error: mapSocialErr(error, fa) } : { ok: true, data };
}

export async function loadFamilyPendingJoinRequests(familyId) {
  if (!supabase || !familyId) return [];
  const { data, error } = await supabase.rpc('get_family_pending_join_requests_v1', { p_family_id: familyId });
  if (error || !Array.isArray(data)) return [];
  return data;
}

export async function reviewFamilyJoinRequest(requestId, accept, fa = true) {
  const { data, error } = await supabase.rpc('review_family_join_request_v1', {
    p_request_id: requestId,
    p_accept: Boolean(accept),
  });
  return error ? { ok: false, error: mapSocialErr(error, fa) } : { ok: true, data };
}

export async function listWealthLeaderboard({ search = '', limit = 50 } = {}, fa = true) {
  if (!supabase) return { ok: false, error: 'Supabase unavailable', data: [] };
  const { data, error } = await supabase.rpc('list_wealth_leaderboard_v1', {
    p_search: String(search || '').trim(),
    p_limit: Number(limit) || 50,
  });
  if (error) return { ok: false, error: mapSocialErr(error, fa), data: [] };
  return { ok: true, data: Array.isArray(data) ? data : [] };
}

export async function loadPublicWealthProfile(userId, fa = true) {
  if (!supabase || !userId) return { ok: false, error: fa ? 'شناسه بازیکن نامعتبر است.' : 'Invalid user ID.' };
  const { data, error } = await supabase.rpc('get_public_wealth_profile_v1', { p_target_user_id: userId });
  if (error) return { ok: false, error: mapSocialErr(error, fa) };
  if (!data) return { ok: false, error: fa ? 'اطلاعات بازیکن یافت نشد.' : 'Player not found.' };
  return { ok: true, data };
}

export async function refreshMyWealthRank() {
  if (!supabase) return;
  await supabase.rpc('refresh_my_wealth_rank_v1').catch(() => {});
}
