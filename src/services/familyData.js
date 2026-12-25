import { supabase } from '../supabaseClient';

export const FAMILY_DEFAULT_BANNER = '/management/family-header-default.jpg';

export const FAMILY_ROLES = [
  { key: 'leader', labelFa: 'رهبر', labelEn: 'Leader', badgeClass: 'is-leader' },
  { key: 'counselor', labelFa: 'مشاور', labelEn: 'Counselor', badgeClass: 'is-counselor' },
  { key: 'official', labelFa: 'عضو رسمی', labelEn: 'Official', badgeClass: 'is-official' },
  { key: 'unofficial', labelFa: 'عضو غیر رسمی', labelEn: 'Unofficial', badgeClass: 'is-unofficial' },
];

export function normalizeFamilyRole(raw) {
  const r = String(raw || 'unofficial').trim().toLowerCase();
  if (['leader', 'boss', 'owner', 'don'].includes(r)) return 'leader';
  if (['counselor', 'advisor', 'consigliere', 'underboss'].includes(r)) return 'counselor';
  if (['official', 'member', 'capo', 'soldier'].includes(r)) return 'official';
  return 'unofficial';
}

export function getFamilyRoleMeta(role) {
  const key = normalizeFamilyRole(role);
  return FAMILY_ROLES.find((r) => r.key === key) || FAMILY_ROLES[3];
}

// Strict role hierarchy permissions (mirrored server-side in SQL RPCs)
export function canInviteToFamily(myRole) {
  const r = normalizeFamilyRole(myRole);
  return r === 'leader' || r === 'counselor';
}

export function canKickMember(myRole, targetRole, isSelf) {
  if (isSelf) return false;
  const actor = normalizeFamilyRole(myRole);
  const target = normalizeFamilyRole(targetRole);
  if (target === 'leader') return false;
  if (actor === 'leader') return true;
  if (actor === 'counselor') return target === 'official' || target === 'unofficial';
  if (actor === 'official') return target === 'unofficial';
  return false;
}

export function getAllowedRoleTargets(myRole, targetRole, isSelf) {
  if (isSelf) return [];
  const actor = normalizeFamilyRole(myRole);
  const target = normalizeFamilyRole(targetRole);
  if (actor === 'leader') {
    return ['leader', 'counselor', 'official', 'unofficial'];
  }
  if (actor === 'counselor' && target === 'unofficial') {
    return ['official'];
  }
  return [];
}

// Online indicator; if offline: minutes (<60m), otherwise hours (>=60m)
export function formatMemberPresence(isOnline, lastSeenAt, fa = true) {
  if (isOnline) {
    return { online: true, text: fa ? 'آنلاین' : 'Online' };
  }
  if (!lastSeenAt) {
    return { online: false, text: fa ? 'آفلاین' : 'Offline' };
  }
  const diffMs = Math.max(0, Date.now() - new Date(lastSeenAt).getTime());
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) {
    const label = fa ? `${new Intl.NumberFormat('fa-IR').format(mins)} دقیقه پیش` : `${mins}m ago`;
    return { online: false, text: fa ? `آخرین بازدید: ${label}` : `Last seen: ${label}` };
  }
  const hours = Math.floor(mins / 60);
  const label = fa ? `${new Intl.NumberFormat('fa-IR').format(hours)} ساعت پیش` : `${hours}h ago`;
  return { online: false, text: fa ? `آخرین بازدید: ${label}` : `Last seen: ${label}` };
}

function mapFamilyErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    NOT_IN_FAMILY: 'شما عضو هیچ فمیلی نیستید.',
    ALREADY_IN_FAMILY: 'شما هم‌اکنون عضو یک فمیلی هستید.',
    LEADER_ONLY: 'فقط رهبر فمیلی اجازه انجام این تغییر را دارد.',
    INVITE_FORBIDDEN: 'فقط رهبر و مشاور فمیلی می‌توانند دعوت ارسال کنند.',
    PLAYER_NOT_FOUND: 'بازیکنی با این نام کاربری پیدا نشد.',
    CANNOT_INVITE_SELF: 'نمی‌توانید خودتان را دعوت کنید.',
    ALREADY_MEMBER: 'این بازیکن هم‌اکنون عضو فمیلی شماست.',
    PLAYER_IN_ANOTHER_FAMILY: 'این بازیکن در فمیلی دیگری عضو است.',
    INVITE_ALREADY_PENDING: 'یک دعوت فعال قبلاً برای این بازیکن ارسال شده است.',
    INVITE_NOT_FOUND: 'این دعوت‌نامه معتبر یا فعال نیست.',
    TRANSFER_LEADERSHIP_FIRST: 'قبل از خروج یا تغییر رتبه، ابتدا رهبری را به عضو دیگری منتقل کنید.',
    FORBIDDEN_ROLE_CHANGE: 'مجوز تغییر رتبه این بازیکن را ندارید.',
    CANNOT_KICK_SELF: 'برای خروج از دکمه «خروج از فمیلی» استفاده کنید.',
    CANNOT_KICK_LEADER: 'امکان اخراج رهبر فمیلی وجود ندارد.',
    FORBIDDEN_KICK: 'مجوز اخراج این بازیکن را ندارید.',
    INVALID_FAMILY_NAME: 'نام فمیلی باید بین ۲ تا ۴۰ کاراکتر باشد.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (raw.toLowerCase().includes('could not find the function') || raw.toLowerCase().includes('does not exist')) {
    return fa
      ? 'عملیات فمیلی در سرور در دسترس نیست؛ نسخه و دسترسی توابع دیتابیس باید بررسی شود.'
      : 'Family server operations are unavailable. Verify the deployed database RPC version and permissions.';
  }
  return raw;
}

export async function loadFamilyPanelBundle(fa = true) {
  if (!supabase) return { ok: false, error: 'Supabase unavailable' };
  const { data, error } = await supabase.rpc('get_family_panel_bundle_v1');
  if (error) return { ok: false, error: mapFamilyErr(error, fa), data: null };
  return { ok: true, data };
}

export async function loadMyFamilyInvites() {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('get_my_family_invites_v1');
  if (error || !Array.isArray(data)) return [];
  return data;
}

export async function createFamily({ name, motto = '' }, fa = true) {
  const { data, error } = await supabase.rpc('create_family_v1', { p_name: name, p_motto: motto });
  return error ? { ok: false, error: mapFamilyErr(error, fa) } : { ok: true, data };
}

export async function updateFamilyMotto(motto, fa = true) {
  const { data, error } = await supabase.rpc('update_family_motto_v1', { p_motto: motto });
  return error ? { ok: false, error: mapFamilyErr(error, fa) } : { ok: true, data };
}

export async function uploadFamilyHeaderBg(familyId, file, fa = true) {
  if (!supabase || !familyId || !file) {
    return { ok: false, error: fa ? 'فایل تصویر معتبر نیست.' : 'Invalid image file.' };
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return { ok: false, error: fa ? 'فرمت مجاز: JPG، PNG یا WebP.' : 'Allowed formats: JPG, PNG, WebP.' };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { ok: false, error: fa ? 'حداکثر حجم تصویر ۲ مگابایت است.' : 'Max image size is 2MB.' };
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `${familyId}/header-${Date.now()}.${ext}`;
  const up = await supabase.storage.from('family-banners').upload(filePath, file, { upsert: true, contentType: file.type });
  if (up.error) return { ok: false, error: mapFamilyErr(up.error, fa) };
  const { data: pub } = supabase.storage.from('family-banners').getPublicUrl(filePath);
  const url = pub?.publicUrl;
  if (!url) return { ok: false, error: fa ? 'دریافت آدرس تصویر ناموفق بود.' : 'Failed to get public URL.' };
  const rpc = await supabase.rpc('update_family_header_bg_v1', { p_header_bg_url: url });
  return rpc.error ? { ok: false, error: mapFamilyErr(rpc.error, fa) } : { ok: true, url };
}

export async function sendFamilyInvite(username, fa = true) {
  const { data, error } = await supabase.rpc('send_family_invite_v1', { p_username: username });
  return error ? { ok: false, error: mapFamilyErr(error, fa) } : { ok: true, data };
}

export async function respondFamilyInvite(inviteId, accept, fa = true) {
  const { data, error } = await supabase.rpc('respond_family_invite_v1', {
    p_invite_id: inviteId,
    p_accept: Boolean(accept),
  });
  return error ? { ok: false, error: mapFamilyErr(error, fa) } : { ok: true, data };
}

export async function leaveFamily(fa = true) {
  const { data, error } = await supabase.rpc('leave_family_v1');
  return error ? { ok: false, error: mapFamilyErr(error, fa) } : { ok: true, data };
}

export async function setFamilyMemberRole(targetUserId, newRole, fa = true) {
  const { data, error } = await supabase.rpc('set_family_member_role_v1', {
    p_target_user_id: targetUserId,
    p_new_role: newRole,
  });
  return error ? { ok: false, error: mapFamilyErr(error, fa) } : { ok: true, data };
}

export async function kickFamilyMember(targetUserId, fa = true) {
  const { data, error } = await supabase.rpc('kick_family_member_v1', {
    p_target_user_id: targetUserId,
  });
  return error ? { ok: false, error: mapFamilyErr(error, fa) } : { ok: true, data };
}

export async function loadPublicPlayerProfile(userId, fa = true) {
  if (!supabase || !userId) return { ok: false, error: fa ? 'شناسه بازیکن نامعتبر است.' : 'Invalid user ID.' };
  const { data, error } = await supabase.rpc('get_public_player_profile_v1', { p_target_user_id: userId });
  if (error) return { ok: false, error: mapFamilyErr(error, fa) };
  if (!data) return { ok: false, error: fa ? 'پروفایل بازیکن یافت نشد.' : 'Profile not found.' };
  return { ok: true, data };
}
