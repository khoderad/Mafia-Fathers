import { supabase } from '../supabaseClient';

export const DEGREE_META = {
  nursing: {
    nameFa: 'مدرک دانشگاهی پرستاری',
    nameEn: 'Nursing Degree',
    fieldFa: 'علوم پزشکی و پرستاری',
    fieldEn: 'Medical & Nursing',
    levelFa: 'کارشناسی',
    levelEn: 'Bachelor',
  },
  officer: {
    nameFa: 'مدرک دانشگاهی افسری',
    nameEn: 'Police Academy Degree',
    fieldFa: 'علوم انتظامی و امنیتی',
    fieldEn: 'Law Enforcement',
    levelFa: 'کارشناسی',
    levelEn: 'Bachelor',
  },
  management: {
    nameFa: 'مدرک دانشگاهی مدیریت',
    nameEn: 'Management Degree',
    fieldFa: 'مدیریت دولتی و مالی',
    fieldEn: 'Public & Financial Management',
    levelFa: 'کارشناسی',
    levelEn: 'Bachelor',
  },
};

export const JOB_META = {
  hospital: { titleFa: 'بیمارستان', titleEn: 'Hospital', image: '/management/job-hospital.jpg', icon: '🏥' },
  police: { titleFa: 'کارمند پلیس', titleEn: 'Police Officer', image: '/management/job-police.jpg', icon: '🛡' },
  municipal: { titleFa: 'کارمند شهرداری', titleEn: 'Municipality', image: '/management/job-municipality.jpg', icon: '🏛' },
  bank: { titleFa: 'کارمند بانک', titleEn: 'Bank Employee', image: '/management/job-bank.jpg', icon: '🏦' },
  criminal: { titleFa: 'خلافکار خیابانی', titleEn: 'Street Criminal', image: null, icon: '🕶' },
  car_dealer: { titleFa: 'نمایشگاه خودرو', titleEn: 'Car Dealership', image: null, icon: '🚘' },
};

export function maskEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return '—';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local[0]}${'*'.repeat(Math.min(4, Math.max(2, local.length - 2)))}${local[local.length - 1]}@${domain}`;
}

export function formatJoinDate(iso, fa = true) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return d.toLocaleDateString(fa ? 'fa-IR' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function formatDurationSince(startIso, endIso = null, fa = true) {
  if (!startIso) return '—';
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return '—';
  const totalMinutes = Math.floor((end - start) / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  if (days >= 30) {
    const months = Math.floor(days / 30);
    const remDays = days % 30;
    return fa
      ? `${months.toLocaleString('fa-IR')} ماه${remDays ? ` و ${remDays.toLocaleString('fa-IR')} روز` : ''}`
      : `${months} mo${remDays ? ` ${remDays} d` : ''}`;
  }
  if (days >= 1) {
    return fa
      ? `${days.toLocaleString('fa-IR')} روز${hours ? ` و ${hours.toLocaleString('fa-IR')} ساعت` : ''}`
      : `${days} d${hours ? ` ${hours} h` : ''}`;
  }
  if (hours >= 1) {
    return fa ? `${hours.toLocaleString('fa-IR')} ساعت` : `${hours} h`;
  }
  const mins = Math.max(1, totalMinutes);
  return fa ? `${mins.toLocaleString('fa-IR')} دقیقه` : `${mins} min`;
}

export function genderLabel(gender, fa = true) {
  if (gender === 'male') return fa ? 'مرد' : 'Male';
  if (gender === 'female') return fa ? 'زن' : 'Female';
  if (gender === 'other') return fa ? 'سایر' : 'Other';
  return fa ? 'ثبت نشده' : 'Not set';
}

export function endReasonLabel(reason, fa = true) {
  const map = {
    resigned: fa ? 'استعفا' : 'Resigned',
    dismissed: fa ? 'اخراج (تخلف / دستگیری)' : 'Dismissed',
    promoted: fa ? 'ارتقا / جابه‌جایی' : 'Promoted',
    transferred: fa ? 'انتقال' : 'Transferred',
    active: fa ? 'در حال فعالیت' : 'Active',
  };
  return map[reason] || (fa ? 'پایان همکاری' : 'Ended');
}

export async function copyToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(String(text));
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const area = document.createElement('textarea');
    area.value = String(text);
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return Boolean(ok);
  } catch {
    return false;
  }
}

function isMissingColumnOrTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42703' ||
    code === '42P01' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    msg.includes('column') ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

/**
 * Compress an uploaded image file to a crisp small JPEG Blob (for Storage)
 * and optionally a tiny data URL fallback (if avatars bucket isn't provisioned yet).
 */
export function compressAvatarFile(file, size = 192, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('AVATAR_COMPRESS_FAILED'));
              return;
            }
            const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function loadFullProfileData(user) {
  if (!supabase || !user?.id) {
    return {
      profile: null,
      degrees: [],
      degreesReady: false,
      certificates: [],
      certificatesReady: false,
      currentJob: null,
      pastJobs: [],
      jobHistoryReady: false,
      schemaExtended: false,
    };
  }

  const userId = user.id;
  const meta = user.user_metadata || {};

  // Read full profile row; gracefully note if extended columns aren't migrated yet.
  const [profileRes, degRes, certRes, histRes, stateRes, saveRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('player_degrees').select('degree_code,issued_at').eq('user_id', userId).order('issued_at', { ascending: false }),
    supabase.from('player_certificates').select('id,certificate_name,issued_at,is_valid').eq('user_id', userId).order('issued_at', { ascending: false }),
    supabase.from('player_job_history').select('id,job_id,job_title,job_icon,started_at,ended_at,last_level,end_reason,is_current').eq('user_id', userId).order('is_current', { ascending: false }).order('started_at', { ascending: false }),
    supabase.from('player_career_state').select('career_id,career_rank,updated_at,criminal_record').eq('user_id', userId).maybeSingle(),
    supabase.from('game_saves').select('save_data').eq('user_id', userId).maybeSingle(),
  ]);

  const row = !profileRes.error && profileRes.data ? profileRes.data : {};
  const schemaExtended = Object.prototype.hasOwnProperty.call(row, 'bank_account_number') ||
    Object.prototype.hasOwnProperty.call(row, 'show_resume_public');

  const xp = Number(row.xp ?? meta.xp ?? 0) || 0;
  const level = Number(row.level ?? meta.level ?? 1) || 1;
  const xpForNext = Math.max(100, level * 100);
  const xpPercent = Math.min(100, Math.max(0, Math.round((xp % xpForNext) / xpForNext * 100)));

  const profile = {
    username: row.username || meta.username || '',
    fullName: row.full_name || meta.full_name || '',
    avatarUrl: row.avatar_url || meta.avatar_url || null,
    bankAccountNumber: row.bank_account_number || null,
    characterAge: row.character_age ?? meta.character_age ?? null,
    characterGender: row.character_gender || meta.character_gender || null,
    joinedAt: row.created_at || user.created_at || null,
    level,
    xp,
    xpForNext,
    xpPercent,
    showResumePublic: typeof row.show_resume_public === 'boolean'
      ? row.show_resume_public
      : Boolean(meta.show_resume_public),
    showJobHistoryPublic: typeof row.show_job_history_public === 'boolean'
      ? row.show_job_history_public
      : Boolean(meta.show_job_history_public),
    maskedEmail: maskEmail(user.email),
    rawEmail: user.email || '',
  };

  const degreesReady = !degRes.error;
  const degrees = degreesReady
    ? (degRes.data || []).map((d) => ({
        code: d.degree_code,
        issuedAt: d.issued_at,
        valid: true,
      }))
    : [];

  const certificatesReady = !certRes.error;
  const certificates = certificatesReady
    ? (certRes.data || []).map((c) => ({
        id: c.id,
        name: c.certificate_name,
        issuedAt: c.issued_at,
        valid: Boolean(c.is_valid),
      }))
    : [];

  const jobHistoryReady = !histRes.error;
  const histRows = jobHistoryReady ? (histRes.data || []) : [];

  let currentJob = histRows.find((j) => j.is_current) || null;
  const pastJobs = histRows.filter((j) => !j.is_current);

  // If history table has no current row, fall back cleanly to live player_career_state / game_saves.
  if (!currentJob) {
    const careerState = !stateRes.error && stateRes.data ? stateRes.data : null;
    const savedCareer = saveRes.data?.save_data?.career || null;
    const activeId = careerState?.career_id || savedCareer?.id || null;
    if (activeId) {
      const m = JOB_META[activeId] || { titleFa: activeId, titleEn: activeId, image: null, icon: '💼' };
      currentJob = {
        id: `active-${activeId}`,
        job_id: activeId,
        job_title: m.titleFa,
        job_icon: m.icon,
        started_at: careerState?.updated_at || null,
        ended_at: null,
        last_level: Math.min(3, Math.max(1, Number(careerState?.career_rank ?? savedCareer?.rank ?? 1) || 1)),
        end_reason: 'active',
        is_current: true,
      };
    }
  }

  return {
    profile,
    degrees,
    degreesReady,
    certificates,
    certificatesReady,
    currentJob,
    pastJobs,
    jobHistoryReady,
    schemaExtended,
  };
}

export async function uploadPlayerAvatar(userId, file, fa = true) {
  if (!supabase || !userId) {
    return { ok: false, error: fa ? 'ابتدا وارد حساب کاربری شوید.' : 'Please sign in first.' };
  }
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: fa ? 'فرمت مجاز تصویر: JPG، PNG یا WebP' : 'Allowed formats: JPG, PNG, WebP.' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: fa ? 'حجم تصویر باید کمتر از ۵ مگابایت باشد.' : 'Image must be under 5 MB.' };
  }

  try {
    const { blob, dataUrl } = await compressAvatarFile(file, 192, 0.82);
    const path = `${userId}/avatar.jpg`;

    // 1. Try Supabase Storage bucket 'avatars' first.
    let finalUrl = null;
    let usedFallback = false;
    const uploadRes = await supabase.storage
      .from('avatars')
      .upload(path, blob, { upsert: true, contentType: 'image/jpeg' });

    if (!uploadRes.error) {
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
      finalUrl = pub?.publicUrl ? `${pub.publicUrl}?t=${Date.now()}` : null;
    }

    if (!finalUrl) {
      // Bucket not yet provisioned — compress smaller and save inside auth user_metadata so it genuinely persists.
      const tiny = await compressAvatarFile(file, 96, 0.65);
      finalUrl = tiny.dataUrl || dataUrl;
      usedFallback = true;
    }

    // 2. Persist URL on profiles table (if column exists) and auth user_metadata.
    let profileSaved = false;
    const profUpdate = await supabase
      .from('profiles')
      .update({ avatar_url: finalUrl, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (!profUpdate.error) profileSaved = true;

    const authUpdate = await supabase.auth.updateUser({
      data: { avatar_url: finalUrl },
    });

    if (authUpdate.error && !profileSaved) {
      return { ok: false, error: authUpdate.error.message };
    }

    return {
      ok: true,
      avatarUrl: finalUrl,
      usedFallback,
      message: usedFallback
        ? (fa ? 'تصویر پروفایل ذخیره شد (برای نگهداری روی Storage باکت avatars را با migration بسازید).' : 'Avatar saved to your account metadata.')
        : (fa ? 'تصویر پروفایل با موفقیت ذخیره شد.' : 'Profile photo updated.'),
    };
  } catch (err) {
    return { ok: false, error: err?.message || (fa ? 'آپلود تصویر ناموفق بود.' : 'Avatar upload failed.') };
  }
}

export async function updatePlayerGender(userId, gender, fa = true) {
  if (!supabase || !userId) return { ok: false, error: fa ? 'ابتدا وارد حساب کاربری شوید.' : 'Please sign in first.' };
  if (!['male', 'female'].includes(gender)) return { ok: false, error: 'INVALID_GENDER' };
  const profileRes = await supabase.from('profiles')
    .update({ character_gender: gender, updated_at: new Date().toISOString() })
    .eq('id', userId);
  let dbSaved = !profileRes.error;
  if (profileRes.error && !isMissingColumnOrTableError(profileRes.error)) {
    return { ok: false, error: profileRes.error.message };
  }
  const authRes = await supabase.auth.updateUser({ data: { character_gender: gender } });
  if (authRes.error && !dbSaved) return { ok: false, error: authRes.error.message };
  return { ok: true, message: fa ? 'جنسیت کاراکتر ذخیره شد.' : 'Character gender saved.' };
}

export async function updatePrivacySetting(userId, key, value, fa = true) {
  if (!supabase || !userId) {
    return { ok: false, error: fa ? 'ابتدا وارد حساب کاربری شوید.' : 'Please sign in first.' };
  }
  const allowedKeys = ['show_resume_public', 'show_job_history_public'];
  if (!allowedKeys.includes(key)) {
    return { ok: false, error: 'INVALID_SETTING' };
  }

  let dbSaved = false;
  const profRes = await supabase
    .from('profiles')
    .update({ [key]: Boolean(value), updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (!profRes.error) {
    dbSaved = true;
  } else if (!isMissingColumnOrTableError(profRes.error)) {
    return { ok: false, error: profRes.error.message };
  }

  const metaRes = await supabase.auth.updateUser({
    data: { [key]: Boolean(value) },
  });

  if (metaRes.error && !dbSaved) {
    return { ok: false, error: metaRes.error.message };
  }

  return {
    ok: true,
    dbSaved,
    message: fa
      ? (value ? 'نمایش عمومی فعال و ذخیره شد.' : 'نمایش عمومی غیرفعال و ذخیره شد.')
      : (value ? 'Public visibility enabled.' : 'Public visibility disabled.'),
  };
}

export async function checkUsernameAvailability(userId, rawUsername) {
  const clean = String(rawUsername || '').trim();
  if (!/^[A-Za-z0-9_]{3,24}$/.test(clean)) {
    return { status: 'invalid', clean };
  }
  if (!supabase) return { status: 'unavailable', clean };
  const { data, error } = await supabase
    .from('profiles')
    .select('id,username')
    .ilike('username', clean)
    .neq('id', userId)
    .limit(1);
  if (error) return { status: 'error', clean, error: error.message };
  if (data && data.length > 0) return { status: 'taken', clean };
  return { status: 'available', clean };
}

export async function updatePlayerUsername(userId, rawUsername, fa = true) {
  if (!supabase || !userId) {
    return { ok: false, error: fa ? 'ابتدا وارد حساب کاربری شوید.' : 'Please sign in first.' };
  }
  const clean = String(rawUsername || '').trim();
  if (!/^[A-Za-z0-9_]{3,24}$/.test(clean)) {
    return {
      ok: false,
      error: fa ? 'نام کاربری باید ۳ تا ۲۴ کاراکتر (حروف انگلیسی، عدد یا _) باشد.' : 'Username must be 3–24 letters, numbers, or underscore.',
    };
  }

  const avail = await checkUsernameAvailability(userId, clean);
  if (avail.status === 'taken') {
    return { ok: false, error: fa ? 'این نام کاربری قبلاً انتخاب شده است.' : 'That username is already taken.' };
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ username: clean, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('id,username')
    .single();

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: fa ? 'این نام کاربری قبلاً انتخاب شده است.' : 'That username is already taken.' };
    }
    return { ok: false, error: error.message };
  }

  await supabase.auth.updateUser({ data: { username: clean } }).catch(() => {});
  return {
    ok: true,
    username: data?.username || clean,
    message: fa ? 'نام کاربری با موفقیت تغییر کرد.' : 'Username updated successfully.',
  };
}

export async function updatePlayerEmail(newEmail, fa = true) {
  if (!supabase) {
    return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  }
  const clean = String(newEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { ok: false, error: fa ? 'فرمت ایمیل واردشده معتبر نیست.' : 'Please enter a valid email address.' };
  }
  const { error } = await supabase.auth.updateUser(
    { email: clean },
    { emailRedirectTo: `${window.location.origin}/` }
  );
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: fa
      ? 'درخواست تغییر ایمیل ثبت شد. لطفاً لینک تأیید ارسال‌شده به ایمیل جدید (و در صورت نیاز ایمیل قبلی) را باز کنید.'
      : 'Email change requested. Check your inbox to confirm.',
  };
}

export async function updatePlayerPassword({ currentEmail, currentPassword, newPassword, confirmPassword }, fa = true) {
  if (!supabase) {
    return { ok: false, error: fa ? 'اتصال به سرور برقرار نیست.' : 'Server unavailable.' };
  }
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, error: fa ? 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد.' : 'New password must be at least 8 characters.' };
  }
  if (newPassword !== confirmPassword) {
    return { ok: false, error: fa ? 'رمز عبور جدید و تکرار آن یکسان نیستند.' : 'Passwords do not match.' };
  }

  if (currentPassword && currentEmail) {
    const verify = await supabase.auth.signInWithPassword({
      email: currentEmail,
      password: currentPassword,
    });
    if (verify.error) {
      return { ok: false, error: fa ? 'رمز عبور فعلی نادرست است.' : 'Current password is incorrect.' };
    }
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: fa ? 'رمز عبور با موفقیت تغییر کرد.' : 'Password updated successfully.',
  };
}

function mapFriendErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: ['ابتدا وارد حساب کاربری خود شوید.', 'Please sign in first.'],
    PLAYER_NOT_FOUND: ['بازیکن موردنظر یافت نشد.', 'Player not found.'],
    SELF_REQUEST_NOT_ALLOWED: ['امکان ارسال درخواست دوستی به خودتان وجود ندارد.', 'You cannot add yourself as a friend.'],
    ALREADY_FRIENDS: ['این بازیکن هم‌اکنون در لیست دوستان شماست.', 'Already friends.'],
    FRIEND_REQUEST_ALREADY_SENT: ['درخواست دوستی قبلاً ارسال شده و در انتظار پاسخ است.', 'Friend request already sent.'],
    FRIEND_REQUEST_INCOMING: ['این بازیکن برای شما درخواست دوستی ارسال کرده است.', 'This player already sent you a friend request.'],
    FRIEND_REQUEST_NOT_FOUND: ['درخواست دوستی یافت نشد.', 'Friend request not found.'],
    FRIEND_REQUEST_NOT_PENDING: ['این درخواست دیگر در انتظار بررسی نیست.', 'This request is no longer pending.'],
    FORBIDDEN_FRIEND_ACTION: ['اجازه انجام این عملیات را ندارید.', 'Forbidden action.'],
  };
  const key = Object.keys(map).find((k) => raw.includes(k));
  if (key) return fa ? map[key][0] : map[key][1];
  const low = raw.toLowerCase();
  if (low.includes('could not find the function') || low.includes('does not exist') || low.includes('schema cache')) {
    return fa
      ? 'فایل مایگریشن 20261225120000_public_profile_viewer_and_friends_v1.sql هنوز روی Supabase اجرا نشده است.'
      : 'Run migration 20261225120000_public_profile_viewer_and_friends_v1.sql in Supabase first.';
  }
  return raw || (fa ? 'خطا در ارتباط با سرور.' : 'Server error.');
}

/**
 * Load another player's profile exclusively via privacy-enforced RPC.
 * Never reads auth email, wallet balances, safe contents, or hidden resume/job rows.
 */
export async function loadPublicProfileData(targetUserId, fa = true) {
  if (!supabase || !targetUserId) {
    return {
      ok: false,
      error: fa ? 'شناسه بازیکن معتبر نیست.' : 'Invalid player identifier.',
      profile: null,
      degrees: [],
      degreesReady: false,
      certificates: [],
      certificatesReady: false,
      currentJob: null,
      pastJobs: [],
      jobHistoryReady: false,
      isSelf: false,
      friendshipStatus: 'none',
      friendshipId: null,
    };
  }

  const { data: row, error } = await supabase.rpc('get_public_player_profile_v1', {
    p_target_user_id: targetUserId,
  });

  if (error) {
    return {
      ok: false,
      error: mapFriendErr(error, fa),
      profile: null,
      degrees: [],
      degreesReady: false,
      certificates: [],
      certificatesReady: false,
      currentJob: null,
      pastJobs: [],
      jobHistoryReady: false,
      isSelf: false,
      friendshipStatus: 'none',
      friendshipId: null,
    };
  }

  if (!row) {
    return {
      ok: false,
      error: fa ? 'پروفایل بازیکن یافت نشد.' : 'Player profile not found.',
      profile: null,
      degrees: [],
      degreesReady: false,
      certificates: [],
      certificatesReady: false,
      currentJob: null,
      pastJobs: [],
      jobHistoryReady: false,
      isSelf: false,
      friendshipStatus: 'none',
      friendshipId: null,
    };
  }

  const isSelf = Boolean(row.is_self);
  const showResumePublic = Boolean(row.show_resume_public);
  const showJobHistoryPublic = Boolean(row.show_job_history_public);

  const xp = Number(row.xp ?? 0) || 0;
  const level = Number(row.level ?? 1) || 1;
  const xpForNext = Math.max(100, level * 100);
  const xpPercent = Math.min(100, Math.max(0, Math.round((xp % xpForNext) / xpForNext * 100)));

  // Defense-in-depth: even if an older server RPC version is live, never expose hidden tabs in client state.
  const canSeeResume = isSelf || showResumePublic;
  const canSeeJobs = isSelf || showJobHistoryPublic;

  const degrees = canSeeResume && Array.isArray(row.degrees)
    ? row.degrees.map((d) => ({
        code: d.degree_code,
        issuedAt: d.issued_at,
        valid: true,
      }))
    : [];

  const certificates = canSeeResume && Array.isArray(row.certificates)
    ? row.certificates.map((c) => ({
        id: c.id,
        name: c.certificate_name,
        issuedAt: c.issued_at,
        valid: Boolean(c.is_valid),
      }))
    : [];

  const jobRows = canSeeJobs && Array.isArray(row.job_history) ? row.job_history : [];
  const currentJob = jobRows.find((j) => j.is_current) || null;
  const pastJobs = jobRows.filter((j) => !j.is_current);

  const rawFriendStatus = String(row.friendship_status || 'none');
  const friendshipStatus = ['self', 'none', 'pending_outgoing', 'pending_incoming', 'friends'].includes(rawFriendStatus)
    ? rawFriendStatus
    : 'none';

  return {
    ok: true,
    isSelf,
    friendshipStatus,
    friendshipId: row.friendship_id || null,
    profile: {
      username: row.username || '',
      fullName: row.full_name || '',
      avatarUrl: row.avatar_url || null,
      bankAccountNumber: row.bank_account_number || null,
      characterAge: row.character_age ?? null,
      characterGender: row.character_gender || null,
      joinedAt: row.created_at || null,
      level,
      xp,
      xpForNext,
      xpPercent,
      showResumePublic,
      showJobHistoryPublic,
      maskedEmail: '',
      rawEmail: '',
    },
    degrees,
    degreesReady: typeof row.degrees_ready === 'boolean' ? row.degrees_ready : true,
    certificates,
    certificatesReady: typeof row.certificates_ready === 'boolean' ? row.certificates_ready : true,
    currentJob,
    pastJobs,
    jobHistoryReady: typeof row.job_history_ready === 'boolean' ? row.job_history_ready : true,
    schemaExtended: true,
  };
}

export async function sendFriendRequest(targetUserId, fa = true) {
  if (!supabase || !targetUserId) {
    return { ok: false, error: fa ? 'شناسه بازیکن نامعتبر است.' : 'Invalid player ID.' };
  }
  const { data, error } = await supabase.rpc('send_friend_request_v1', {
    p_target_user_id: targetUserId,
  });
  if (error) return { ok: false, error: mapFriendErr(error, fa) };
  return {
    ok: true,
    friendshipId: data?.friendship_id || null,
    status: data?.status || 'pending_outgoing',
    message: fa ? 'درخواست دوستی ارسال شد.' : 'Friend request sent.',
  };
}

export async function respondFriendRequest(friendshipId, accept, fa = true) {
  if (!supabase || !friendshipId) {
    return { ok: false, error: fa ? 'درخواست دوستی نامعتبر است.' : 'Invalid friend request.' };
  }
  const { data, error } = await supabase.rpc('respond_friend_request_v1', {
    p_friendship_id: friendshipId,
    p_accept: Boolean(accept),
  });
  if (error) return { ok: false, error: mapFriendErr(error, fa) };
  return {
    ok: true,
    friendshipId: data?.friendship_id || null,
    status: data?.status || (accept ? 'friends' : 'none'),
    message: accept
      ? (fa ? 'درخواست دوستی پذیرفته شد.' : 'Friend request accepted.')
      : (fa ? 'درخواست دوستی رد شد.' : 'Friend request declined.'),
  };
}

export async function cancelFriendRequest(friendshipId, fa = true) {
  if (!supabase || !friendshipId) {
    return { ok: false, error: fa ? 'درخواست دوستی نامعتبر است.' : 'Invalid friend request.' };
  }
  const { data, error } = await supabase.rpc('cancel_friend_request_v1', {
    p_friendship_id: friendshipId,
  });
  if (error) return { ok: false, error: mapFriendErr(error, fa) };
  return {
    ok: true,
    friendshipId: null,
    status: data?.status || 'none',
    message: fa ? 'درخواست دوستی لغو شد.' : 'Friend request cancelled.',
  };
}

