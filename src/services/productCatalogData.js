import { supabase } from '../supabaseClient';

// Strictly the 4 currently supported business categories.
// Other categories remain extensible in the DB schema but MUST NOT appear in current UI.
export const PRODUCT_CATEGORIES = [
  {
    id: 'mobile',
    labelFa: 'موبایل‌فروشی',
    labelEn: 'Mobile Store',
    image: '/admin/products/cat-mobile.jpg',
    icon: '📱',
  },
  {
    id: 'jewelry',
    labelFa: 'جواهرفروشی',
    labelEn: 'Jewelry Store',
    image: '/admin/products/cat-jewelry.jpg',
    icon: '💎',
  },
  {
    id: 'car_dealer',
    labelFa: 'نمایشگاه خودرو',
    labelEn: 'Car Dealership',
    image: '/admin/products/cat-cardealer.jpg',
    icon: '🏎️',
  },
  {
    id: 'gun_shop',
    labelFa: 'گان‌شاپ',
    labelEn: 'Gun Shop',
    image: '/admin/products/cat-gunshop.jpg',
    icon: '🎯',
  },
];

export const SUPPORTED_CATEGORY_IDS = new Set(PRODUCT_CATEGORIES.map((c) => c.id));

export function getCategoryMeta(catId) {
  return PRODUCT_CATEGORIES.find((c) => c.id === catId) || null;
}

export function isCentralCatalogStore(shopType, category) {
  if (shopType === 'car_dealer' || shopType === 'gun_shop') return true;
  if (shopType === 'regular_store' && (category === 'mobile' || category === 'jewelry')) return true;
  return false;
}

function makeRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function mapProductErr(err, fa = true) {
  const raw = String(err?.message || err || '');
  const map = {
    AUTH_REQUIRED: ['ابتدا وارد حساب کاربری خود شوید.', 'Please sign in first.'],
    ADMIN_ACCESS_DENIED: ['دسترسی مدیریتی برای مدیریت محصولات مرکزی تأیید نشد.', 'Admin access denied.'],
    UNSUPPORTED_CATEGORY: ['این دسته‌بندی در نسخه فعلی پشتیبانی نمی‌شود.', 'Unsupported category.'],
    INVALID_PRODUCT_NAME: ['نام محصول باید بین ۲ تا ۸۰ کاراکتر باشد.', 'Name must be 2–80 characters.'],
    IMAGE_REQUIRED: ['آپلود تصویر محصول الزامی است.', 'Product image is required.'],
    INVALID_PRICE: ['قیمت خرید اولیه باید عدد صحیح بزرگ‌تر از صفر باشد.', 'Initial price must be greater than zero.'],
    INVALID_QTY: ['تعداد خرید باید بین ۱ تا ۵۰ عدد باشد.', 'Quantity must be between 1 and 50.'],
    PRODUCT_NOT_FOUND: ['محصول موردنظر یافت نشد.', 'Product not found.'],
    PRODUCT_NOT_AVAILABLE: ['این محصول در حال حاضر غیرفعال یا حذف شده است.', 'This product is no longer available.'],
    PRODUCT_CATEGORY_MISMATCH: ['این محصول متعلق به دسته‌بندی این کسب‌وکار نیست.', 'Product category mismatch.'],
    BUSINESS_ACCESS_DENIED: ['شما مالک این کسب‌وکار نیستید.', 'You do not own this business.'],
    BUSINESS_NOT_ACTIVE: ['این کسب‌وکار در حال حاضر فعال نیست.', 'Business is not active.'],
    BUSINESS_NOT_FOUND: ['کسب‌وکار موردنظر یافت نشد.', 'Business not found.'],
    DRIVING_LICENSE_REQUIRED: ['برای خرید خودرو داشتن گواهینامه رانندگی معتبر الزامی است.', 'Valid driving license required.'],
    NOT_ENOUGH_CASH: ['موجودی نقدی شما برای این خرید کافی نیست.', 'Insufficient balance.'],
    WALLET_NOT_FOUND: ['کیف پول بازیکن یافت نشد.', 'Wallet not found.'],
    STORE_NOT_FOUND: ['نمایشگاه موردنظر فعال نیست یا یافت نشد.', 'Dealership not found.'],
    SHOWCASE_ITEM_NOT_FOUND: ['این خودرو دیگر در ویترین موجود نیست.', 'Vehicle is no longer available.'],
    CANNOT_BUY_OWN_CAR: ['مالک نمایشگاه نمی‌تواند خودروی ویترین خودش را بخرد.', 'You cannot buy from your own dealership.'],
    SELLER_WALLET_NOT_FOUND: ['کیف پول مالک نمایشگاه یافت نشد.', 'Dealership owner wallet not found.'],
    PRICE_OUT_OF_RANGE: ['قیمت فروش باید بین قیمت خرید و حداکثر ۲۰٪ بیشتر از آن باشد.', 'Sale price is outside the allowed range.'],
  };
  const hit = Object.keys(map).find((k) => raw.includes(k));
  if (hit) return fa ? map[hit][0] : map[hit][1];
  const low = raw.toLowerCase();
  if (
    low.includes('list_car_dealer_showcase_v1') ||
    low.includes('buy_car_dealer_showcase_v1') ||
    low.includes('car_dealer_sales')
  ) {
    return fa
      ? 'زیرساخت ویترین نمایشگاه خودرو در دیتابیس در دسترس نیست؛ مایگریشن 20261227190000_car_dealer_showcase_flow_v1.sql را بررسی کنید.'
      : 'Car dealership showcase database migration is unavailable; check 20261227190000_car_dealer_showcase_flow_v1.sql.';
  }
  if (
    low.includes('admin_list_products_v1') ||
    low.includes('admin_create_product_v1') ||
    low.includes('list_business_purchase_catalog_v1') ||
    low.includes('business_products') ||
    low.includes('business_product_purchases')
  ) {
    return fa
      ? 'زیرساخت کاتالوگ محصولات در دیتابیس در دسترس نیست؛ مایگریشن 20261225180000_admin_product_catalog_v1.sql را بررسی کنید.'
      : 'Product catalog database migration is unavailable; check 20261225180000_admin_product_catalog_v1.sql.';
  }
  if (low.includes('could not find the function') || low.includes('does not exist') || low.includes('schema cache')) {
    return fa
      ? 'یکی از توابع دیتابیس در دسترس نیست. نام تابع و وضعیت مایگریشن‌های Supabase را بررسی کنید.'
      : 'A database function is unavailable. Check the function name and applied Supabase migrations.';
  }
  return raw || (fa ? 'خطا در ارتباط با سرور.' : 'Server error.');
}

/**
 * Compress image cleanly to JPEG Blob before uploading to Supabase Storage.
 */
function compressProductImage(file, maxSide = 720, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خواندن فایل تصویر ناموفق بود.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('فایل انتخاب‌شده تصویر معتبر نیست.'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            if (!blob) reject(new Error('آماده‌سازی تصویر ناموفق بود.'));
            else resolve(blob);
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

/**
 * Upload product image strictly to Supabase Storage bucket 'product-images'.
 */
export async function uploadProductImage(category, file) {
  if (!supabase) return { ok: false, error: 'اتصال به Supabase برقرار نیست.' };
  if (!SUPPORTED_CATEGORY_IDS.has(category)) return { ok: false, error: 'دسته‌بندی نامعتبر است.' };
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!file || !allowed.includes(file.type)) {
    return { ok: false, error: 'فرمت مجاز تصویر: JPG، PNG یا WebP.' };
  }
  if (file.size > 3 * 1024 * 1024) {
    return { ok: false, error: 'حجم تصویر باید کمتر از ۳ مگابایت باشد.' };
  }
  try {
    const blob = await compressProductImage(file, 720, 0.85);
    const path = `${category}/${makeRequestId()}.jpg`;
    const { error } = await supabase.storage
      .from('product-images')
      .upload(path, blob, { upsert: false, contentType: 'image/jpeg' });
    if (error) {
      return {
        ok: false,
        error: `آپلود در Supabase Storage ناموفق بود: ${error.message}`,
      };
    }
    const { data: pub } = supabase.storage.from('product-images').getPublicUrl(path);
    if (!pub?.publicUrl) {
      return { ok: false, error: 'دریافت لینک عمومی تصویر ناموفق بود.' };
    }
    return { ok: true, url: pub.publicUrl, path };
  } catch (err) {
    return { ok: false, error: err?.message || 'آپلود تصویر ناموفق بود.' };
  }
}

// ---------- Admin RPCs ----------
export async function adminListProducts(category = null, includeInactive = true) {
  if (!supabase) return { ok: false, error: 'Supabase unavailable', counts: {}, products: [] };
  const { data, error } = await supabase.rpc('admin_list_products_v1', {
    p_category: category || null,
    p_include_inactive: Boolean(includeInactive),
  });
  if (error) return { ok: false, error: mapProductErr(error, true), counts: {}, products: [] };
  return {
    ok: true,
    counts: data?.counts || {},
    products: Array.isArray(data?.products) ? data.products : [],
  };
}

export async function adminCreateProduct({ category, name, imageUrl, purchasePrice, isActive = true, metadata = {} }) {
  const { data, error } = await supabase.rpc('admin_create_product_v1', {
    p_category: category,
    p_name: String(name || '').trim(),
    p_image_url: String(imageUrl || '').trim(),
    p_purchase_price: Math.floor(Number(purchasePrice)),
    p_is_active: Boolean(isActive),
    p_metadata: metadata,
  });
  return error ? { ok: false, error: mapProductErr(error, true) } : { ok: true, data };
}

export async function adminUpdateProduct({ id, name, imageUrl, purchasePrice, isActive, metadata = null }) {
  const { data, error } = await supabase.rpc('admin_update_product_v1', {
    p_product_id: id,
    p_name: String(name || '').trim(),
    p_image_url: String(imageUrl || '').trim(),
    p_purchase_price: Math.floor(Number(purchasePrice)),
    p_is_active: Boolean(isActive),
    p_metadata: metadata,
  });
  return error ? { ok: false, error: mapProductErr(error, true) } : { ok: true, data };
}

export async function adminDeleteProduct(id) {
  const { data, error } = await supabase.rpc('admin_delete_product_v1', { p_product_id: id });
  return error ? { ok: false, error: mapProductErr(error, true) } : { ok: true, data };
}

// ---------- Player Business RPCs ----------
export async function loadBusinessPurchaseCatalog(storeId, fa = true) {
  if (!supabase || !storeId) return { ok: false, error: fa ? 'کسب‌وکار نامعتبر است.' : 'Invalid store.', data: [] };
  const { data, error } = await supabase.rpc('list_business_purchase_catalog_v1', { p_store_id: storeId });
  if (error) return { ok: false, error: mapProductErr(error, fa), data: [] };
  return { ok: true, data: Array.isArray(data) ? data : [] };
}

export async function loadCarDealerShowcase(storeId, fa = true) {
  if (!supabase || !storeId) return { ok: false, error: fa ? 'نمایشگاه نامعتبر است.' : 'Invalid dealership.', data: [] };
  const { data, error } = await supabase.rpc('list_car_dealer_showcase_v1', { p_store_id: storeId });
  if (error) return { ok: false, error: mapProductErr(error, fa), data: [] };
  return { ok: true, data: Array.isArray(data) ? data : [] };
}

export async function buyCarDealerShowcaseCar(storeId, inventoryId, fa = true) {
  if (!supabase || !storeId || !inventoryId) return { ok: false, error: fa ? 'اطلاعات خرید خودرو ناقص است.' : 'Invalid vehicle purchase.' };
  const { data, error } = await supabase.rpc('buy_car_dealer_showcase_v1', {
    p_store_id: storeId,
    p_inventory_id: inventoryId,
    p_request_id: makeRequestId(),
  });
  return error ? { ok: false, error: mapProductErr(error, fa) } : { ok: true, data };
}

export async function updateCarDealerShowcasePrice(itemId, salePrice, fa = true) {
  if (!supabase || !itemId) return { ok: false, error: fa ? 'خودرو نامعتبر است.' : 'Invalid vehicle.' };
  const { data, error } = await supabase.rpc('shop_update_price_v1', {
    p_item_id: itemId,
    p_new_price: Math.floor(Number(salePrice)),
  });
  return error ? { ok: false, error: mapProductErr(error, fa) } : { ok: true, data };
}

export async function purchaseBusinessProduct({ storeId, productId, qty }, fa = true) {
  if (!supabase || !storeId || !productId) return { ok: false, error: fa ? 'اطلاعات خرید ناقص است.' : 'Invalid request.' };
  const { data, error } = await supabase.rpc('purchase_business_product_v1', {
    p_store_id: storeId,
    p_product_id: productId,
    p_qty: Math.floor(Number(qty)),
    p_request_id: makeRequestId(),
  });
  return error ? { ok: false, error: mapProductErr(error, fa) } : { ok: true, data };
}
