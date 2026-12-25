import { supabase } from '../supabaseClient';

export const MOBILE_APPS = [
  { id: 'market', minLevel: 3, titleFa: 'آگهی‌ها', titleEn: 'Market', icon: '/mobile/icon-market.jpg', row: 1, col: 1 },
  { id: 'contacts', minLevel: 0, titleFa: 'مخاطبین', titleEn: 'Contacts', icon: '/mobile/icon-contacts.jpg', row: 1, col: 2 },
  { id: 'notifications', minLevel: 0, titleFa: 'اعلان‌ها', titleEn: 'Notifications', icon: '/mobile/icon-notifications.jpg', row: 1, col: 3 },
  // Row 2 Col 1 is intentionally EMPTY per official Nexora Mobile specification.
  { id: 'crypto', minLevel: 5, titleFa: 'بازار ارز دیجیتال', titleEn: 'Crypto Market', icon: '/mobile/icon-crypto.jpg', row: 2, col: 2 },
  { id: 'bank', minLevel: 4, titleFa: 'همراه بانک', titleEn: 'Nexora Bank', icon: '/mobile/icon-bank.jpg', row: 2, col: 3 },
];

export function makeRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function formatTehranTime(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}

export function formatRelativeFa(iso, fa = true) {
  if (!iso) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const f = new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US');
  if (diffSec < 60) return fa ? 'لحظاتی پیش' : 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return fa ? `${f.format(mins)} دقیقه پیش` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return fa ? `${f.format(hrs)} ساعت پیش` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return fa ? `${f.format(days)} روز پیش` : `${days}d ago`;
}

function mapErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const dict = {
    AUTH_REQUIRED: ['ابتدا وارد حساب کاربری خود شوید.', 'Please sign in first.'],
    LEVEL_REQUIRED_3: ['برای استفاده از آگهی‌ها حداقل سطح ۳ لازم است.', 'Level 3 required for Market.'],
    LEVEL_REQUIRED_4: ['برای استفاده از همراه بانک حداقل سطح ۴ لازم است.', 'Level 4 required for Nexora Bank.'],
    LEVEL_REQUIRED_5: ['برای استفاده از بازار ارز دیجیتال حداقل سطح ۵ لازم است.', 'Level 5 required for Crypto.'],
    INVALID_ACCOUNT_NUMBER: ['شماره حساب باید دقیقاً ۶ رقم باشد.', 'Account number must be 6 digits.'],
    ACCOUNT_NOT_FOUND: ['شماره حساب مقصد یافت نشد.', 'Account not found.'],
    CANNOT_TRANSFER_TO_SELF: ['انتقال به حساب خودتان مجاز نیست.', 'Cannot transfer to yourself.'],
    NOT_ENOUGH_BANK_BALANCE: ['موجودی حساب بانکی کافی نیست.', 'Insufficient bank balance.'],
    NOT_ENOUGH_CRYPTO_USD: ['موجودی دلاری کیف پول ارز دیجیتال کافی نیست.', 'Insufficient crypto USD balance.'],
    NOT_ENOUGH_CRYPTO_HOLDING: ['مقدار ارز دیجیتال موجود برای فروش کافی نیست.', 'Insufficient crypto balance.'],
    USER_BLOCKED: ['ارسال پیام به این کاربر به دلیل مسدودیت امکان‌پذیر نیست.', 'Messaging blocked.'],
    NOT_ASSET_OWNER: ['شما مالک واقعی این دارایی نیستید.', 'You do not own this asset.'],
    LISTING_ALREADY_ACTIVE: ['برای این دارایی هم‌اکنون یک آگهی فعال ثبت شده است.', 'Listing already active.'],
    LISTING_NOT_ACTIVE: ['این آگهی دیگر فعال نیست.', 'Listing is no longer active.'],
    CANNOT_BUY_OWN_LISTING: ['امکان خرید آگهی خودتان وجود ندارد.', 'Cannot buy your own listing.'],
    ASSET_OWNERSHIP_CHANGED: ['مالکیت این دارایی تغییر کرده است.', 'Asset ownership changed.'],
    BUYER_INSUFFICIENT_FUNDS: ['موجودی حساب بانکی خریدار کافی نیست.', 'Buyer has insufficient funds.'],
    INVALID_PRICE: ['لطفاً قیمت معتبر وارد کنید.', 'Enter a valid price.'],
    INVALID_AMOUNT: ['لطفاً مبلغ معتبر وارد کنید.', 'Enter a valid amount.'],
    OFFER_NOT_PENDING: ['این پیشنهاد دیگر در انتظار بررسی نیست.', 'Offer is no longer pending.'],
  };
  const hit = Object.keys(dict).find((k) => raw.includes(k));
  if (hit) return fa ? dict[hit][0] : dict[hit][1];
  const low = raw.toLowerCase();
  if (low.includes('could not find the function') || low.includes('does not exist') || low.includes('schema cache')) {
    return fa
      ? 'فایل مایگریشن 20261225140000_nexora_mobile_os_v1.sql هنوز روی Supabase اجرا نشده است.'
      : 'Run migration 20261225140000_nexora_mobile_os_v1.sql in Supabase first.';
  }
  return raw || (fa ? 'خطا در ارتباط با سرور.' : 'Server error.');
}

// ---------- Notifications ----------
export async function loadNotifications(userId, fa = true) {
  if (!supabase || !userId) return { ok: true, data: [] };
  const { data, error } = await supabase
    .from('player_notifications')
    .select('id,category,title,body,action_type,action_ref_id,is_read,created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) return { ok: false, error: mapErr(error, fa), data: [] };
  return { ok: true, data: data || [] };
}

export async function markNotificationsRead(ids = null, fa = true) {
  const { error } = await supabase.rpc('mark_notifications_read_v1', { p_ids: ids });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true };
}

export async function deleteNotification(id, fa = true) {
  const { error } = await supabase.from('player_notifications').delete().eq('id', id);
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true };
}

export async function clearAllNotifications(fa = true) {
  const { error } = await supabase.rpc('clear_notifications_v1');
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true };
}

// ---------- Contacts & DMs ----------
export async function loadContacts(search = '', fa = true) {
  if (!supabase) return { ok: false, error: 'Supabase unavailable', data: { total_count: 0, online_count: 0, contacts: [] } };
  const { data, error } = await supabase.rpc('list_mobile_contacts_v1', { p_search: search || '' });
  if (error) return { ok: false, error: mapErr(error, fa), data: { total_count: 0, online_count: 0, contacts: [] } };
  return { ok: true, data: data || { total_count: 0, online_count: 0, contacts: [] } };
}

export async function loadDirectMessages(myId, peerId, fa = true) {
  if (!supabase || !myId || !peerId) return { ok: true, data: [] };
  const { data, error } = await supabase
    .from('direct_messages')
    .select('id,sender_id,recipient_id,body,is_read,read_at,created_at')
    .or(`and(sender_id.eq.${myId},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${myId})`)
    .order('created_at', { ascending: true })
    .limit(100);
  if (error) return { ok: false, error: mapErr(error, fa), data: [] };
  return { ok: true, data: data || [] };
}

export async function sendDirectMessage(recipientId, body, fa = true) {
  const { data, error } = await supabase.rpc('send_direct_message_v1', {
    p_recipient_id: recipientId,
    p_body: String(body || '').trim(),
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

export async function markDmRead(peerId) {
  if (!supabase || !peerId) return;
  await supabase.rpc('mark_dm_read_v1', { p_peer_id: peerId }).catch(() => {});
}

export async function contactAction(targetId, action, fa = true) {
  const { error } = await supabase.rpc('remove_or_block_contact_v1', {
    p_target_id: targetId,
    p_action: action,
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true };
}

// ---------- Mobile Bank (LV. 4+) ----------
export async function loadMobileBankDashboard(limit = 5, fa = true) {
  const { data, error } = await supabase.rpc('get_mobile_bank_dashboard_v1', { p_limit: limit });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

export async function lookupBankAccount(accountNumber, fa = true) {
  const clean = String(accountNumber || '').trim();
  if (!/^[0-9]{6}$/.test(clean)) return { ok: false, error: fa ? 'شماره حساب باید ۶ رقم باشد.' : '6 digits required.' };
  const { data, error } = await supabase.rpc('lookup_player_by_account_v1', { p_account_number: clean });
  if (error) return { ok: false, error: mapErr(error, fa) };
  if (!data) return { ok: false, error: fa ? 'حسابی با این شماره یافت نشد.' : 'Account not found.' };
  return { ok: true, data };
}

export async function submitMobileBankTransfer(accountNumber, amount, fa = true) {
  const { data, error } = await supabase.rpc('mobile_bank_transfer_v1', {
    p_account_number: String(accountNumber || '').trim(),
    p_amount: Math.floor(Number(amount)),
    p_request_id: makeRequestId(),
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

// ---------- Nexora Market (LV. 3+) ----------
export async function loadMarketListings({ assetType = 'vehicle', search = '', maxPrice = null } = {}, fa = true) {
  const { data, error } = await supabase.rpc('list_market_listings_v1', {
    p_asset_type: assetType,
    p_search: search || '',
    p_max_price: maxPrice && Number(maxPrice) > 0 ? Math.floor(Number(maxPrice)) : null,
  });
  return error ? { ok: false, error: mapErr(error, fa), data: [] } : { ok: true, data: Array.isArray(data) ? data : [] };
}

export async function createMarketListing({ assetType, assetId, price, description = '' }, fa = true) {
  const { data, error } = await supabase.rpc('create_market_listing_v1', {
    p_asset_type: assetType,
    p_asset_id: assetId,
    p_asking_price: Math.floor(Number(price)),
    p_description: description || '',
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

export async function cancelMarketListing(listingId, fa = true) {
  const { error } = await supabase.rpc('cancel_market_listing_v1', { p_listing_id: listingId });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true };
}

export async function updateMarketListing(listingId, price, description = '', fa = true) {
  const { error } = await supabase.rpc('update_market_listing_v1', {
    p_listing_id: listingId,
    p_asking_price: Math.floor(Number(price)),
    p_description: description || '',
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true };
}

export async function buyMarketListingNow(listingId, fa = true) {
  const { data, error } = await supabase.rpc('buy_market_listing_now_v1', {
    p_listing_id: listingId,
    p_request_id: makeRequestId(),
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

export async function submitMarketOffer(listingId, offerPrice, message = '', fa = true) {
  const { data, error } = await supabase.rpc('submit_market_offer_v1', {
    p_listing_id: listingId,
    p_offer_price: Math.floor(Number(offerPrice)),
    p_message: message || '',
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

export async function loadMyMarketOffers(fa = true) {
  const { data, error } = await supabase.rpc('list_market_offers_for_me_v1');
  return error ? { ok: false, error: mapErr(error, fa), data: [] } : { ok: true, data: Array.isArray(data) ? data : [] };
}

export async function respondMarketOffer(offerId, accept, fa = true) {
  const { data, error } = await supabase.rpc('respond_market_offer_v1', {
    p_offer_id: offerId,
    p_accept: Boolean(accept),
    p_request_id: makeRequestId(),
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

// ---------- Crypto Wallet & Market (LV. 5+) ----------
export async function loadCryptoDashboard(timeframe = '24H', fa = true) {
  const { data, error } = await supabase.rpc('get_crypto_dashboard_v1', { p_timeframe: timeframe });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

export async function transferCryptoUsd(direction, amount, fa = true) {
  const { data, error } = await supabase.rpc('crypto_transfer_usd_v1', {
    p_direction: direction,
    p_amount: Math.floor(Number(amount)),
    p_request_id: makeRequestId(),
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}

export async function executeCryptoTrade({ symbol, side, usdAmount, useBank = false }, fa = true) {
  const { data, error } = await supabase.rpc('trade_crypto_v1', {
    p_symbol: symbol,
    p_side: side,
    p_usd_amount: Number(usdAmount),
    p_use_bank: Boolean(useBank),
    p_request_id: makeRequestId(),
  });
  return error ? { ok: false, error: mapErr(error, fa) } : { ok: true, data };
}
