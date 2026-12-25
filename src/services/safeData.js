import { supabase } from '../supabaseClient';

function reqId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function getJewelryEmoji(itemKey = '', itemName = '') {
  const probe = `${itemKey} ${itemName}`.toLowerCase();
  if (probe.includes('watch') || probe.includes('ساعت')) return '⌚';
  if (probe.includes('ring') || probe.includes('انگشتر')) return '💍';
  if (probe.includes('chain') || probe.includes('necklace') || probe.includes('گردن')) return '📿';
  if (probe.includes('bracelet') || probe.includes('دستبند')) return '✨';
  if (probe.includes('emerald') || probe.includes('زمرد') || probe.includes('diamond') || probe.includes('الماس')) return '💎';
  return '💎';
}

function mapSafeErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: 'ابتدا وارد حساب کاربری خود شوید.',
    INVALID_AMOUNT: 'مبلغ واردشده معتبر نیست.',
    INVALID_REQUEST: 'درخواست نامعتبر است.',
    INVALID_USERNAME: 'لطفاً نام کاربری مقصد را وارد کنید.',
    WALLET_NOT_FOUND: 'کیف پول شما یافت نشد.',
    NOT_ENOUGH_CASH: 'موجودی کیف پول نقد شما کافی نیست (پول بانکی قابل واریز به گاوصندوق نیست).',
    NOT_ENOUGH_SAFE_BALANCE: 'موجودی پول نقد داخل گاوصندوق کافی نیست.',
    JEWELRY_NOT_FOUND: 'این جواهر در گاوصندوق شما یافت نشد.',
    RECIPIENT_NOT_FOUND: 'بازیکنی با این نام کاربری (Username) یافت نشد.',
    CANNOT_TRANSFER_TO_SELF: 'نمی‌توانید جواهر را به حساب خودتان انتقال دهید.',
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit] : hit;
  if (
    raw.toLowerCase().includes('could not find the function') ||
    raw.toLowerCase().includes('safe_balance') ||
    raw.toLowerCase().includes('does not exist')
  ) {
    return fa
      ? 'عملیات گاوصندوق و جواهرات در سرور در دسترس نیست؛ نسخه و دسترسی توابع دیتابیس باید بررسی شود.'
      : 'Safe and jewelry server operations are unavailable. Verify the deployed database RPC version and permissions.';
  }
  return raw;
}

export async function loadSafeState(userId) {
  if (!supabase || !userId) {
    return { cashBalance: 0, safeBalance: 0, bankBalance: 0, jewelry: [], migrationMissing: false };
  }

  let cashBalance = 0;
  let safeBalance = 0;
  let bankBalance = 0;
  let migrationMissing = false;

  const wRes = await supabase
    .from('player_wallets')
    .select('balance, safe_balance, bank_account_balance')
    .eq('user_id', userId)
    .maybeSingle();

  if (wRes.error) {
    migrationMissing = true;
    const fallback = await supabase
      .from('player_wallets')
      .select('balance')
      .eq('user_id', userId)
      .maybeSingle();
    cashBalance = Number(fallback.data?.balance || 0);
  } else if (wRes.data) {
    cashBalance = Number(wRes.data.balance || 0);
    safeBalance = Number(wRes.data.safe_balance || 0);
    bankBalance = Number(wRes.data.bank_account_balance || 0);
  }

  const jRes = await supabase
    .from('player_jewelry_items')
    .select('id, item_key, item_name, price, purchased_at')
    .eq('user_id', userId)
    .order('purchased_at', { ascending: false });

  return {
    cashBalance,
    safeBalance,
    bankBalance,
    jewelry: jRes.error ? [] : (jRes.data || []),
    migrationMissing,
  };
}

export async function safeDepositCash(amount, fa = true) {
  const num = Math.floor(Number(amount));
  if (!Number.isFinite(num) || num <= 0) {
    return { ok: false, error: fa ? 'مبلغ واردشده معتبر نیست.' : 'Invalid amount.' };
  }
  const { data, error } = await supabase.rpc('safe_deposit_cash_v1', {
    p_amount: num,
    p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapSafeErr(error, fa) } : { ok: true, data };
}

export async function safeWithdrawCash(amount, fa = true) {
  const num = Math.floor(Number(amount));
  if (!Number.isFinite(num) || num <= 0) {
    return { ok: false, error: fa ? 'مبلغ واردشده معتبر نیست.' : 'Invalid amount.' };
  }
  const { data, error } = await supabase.rpc('safe_withdraw_cash_v1', {
    p_amount: num,
    p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapSafeErr(error, fa) } : { ok: true, data };
}

export async function sellSafeJewelry(jewelryId, fa = true) {
  const { data, error } = await supabase.rpc('sell_safe_jewelry_v1', {
    p_jewelry_id: jewelryId,
    p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapSafeErr(error, fa) } : { ok: true, data };
}

export async function lookupPlayerByUsername(username, fa = true) {
  const clean = String(username || '').trim().replace(/^@+/, '');
  if (!clean) return { ok: false, error: fa ? 'نام کاربری را وارد کنید.' : 'Enter a username.' };
  const { data, error } = await supabase.rpc('lookup_player_by_username_v1', {
    p_username: clean,
  });
  if (error) return { ok: false, error: mapSafeErr(error, fa) };
  if (!data) return { ok: false, error: fa ? 'بازیکنی با این نام کاربری یافت نشد.' : 'Player not found.' };
  if (data.is_self) return { ok: false, error: fa ? 'نمی‌توانید به حساب خودتان انتقال دهید.' : 'Cannot transfer to yourself.' };
  return { ok: true, data };
}

export async function transferSafeJewelry(jewelryId, recipientUsername, fa = true) {
  const clean = String(recipientUsername || '').trim().replace(/^@+/, '');
  if (!clean) {
    return { ok: false, error: fa ? 'لطفاً نام کاربری مقصد را وارد کنید.' : 'Enter recipient username.' };
  }
  const { data, error } = await supabase.rpc('transfer_safe_jewelry_v1', {
    p_jewelry_id: jewelryId,
    p_recipient_username: clean,
    p_request_id: reqId(),
  });
  return error ? { ok: false, error: mapSafeErr(error, fa) } : { ok: true, data };
}
