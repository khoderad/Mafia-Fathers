import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatMoney } from '../services/playerData.js';
import {
  getJewelryEmoji,
  loadSafeState,
  lookupPlayerByUsername,
  safeDepositCash,
  safeWithdrawCash,
  sellSafeJewelry,
  transferSafeJewelry,
} from '../services/safeData.js';

export default function SafePanel({
  session,
  fa = true,
  fallbackCash = 0,
  fallbackJewelry = [],
  onOpenMobileBank,
  onChanged,
}) {
  const userId = session?.user?.id || null;
  const [loading, setLoading] = useState(false);
  const [cashBalance, setCashBalance] = useState(Number(fallbackCash || 0));
  const [safeBalance, setSafeBalance] = useState(0);
  const [jewelry, setJewelry] = useState(Array.isArray(fallbackJewelry) ? fallbackJewelry : []);
  const [migrationMissing, setMigrationMissing] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'ok'|'err'|'warn', text }

  // Active popup: null | { kind: 'deposit' | 'withdraw' | 'sell' | 'transfer', item?: object }
  const [modal, setModal] = useState(null);
  const [amountInput, setAmountInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [lookupResult, setLookupResult] = useState(null); // { ok, data?, error? }
  const [modalErr, setModalErr] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const state = await loadSafeState(userId);
      setCashBalance(state.cashBalance);
      setSafeBalance(state.safeBalance);
      setJewelry(state.jewelry);
      setMigrationMissing(state.migrationMissing);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    refresh();
  }, [userId, refresh]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) setModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, busy]);

  function openModal(nextModal) {
    setNotice(null);
    setModalErr('');
    setAmountInput('');
    setUsernameInput('');
    setLookupResult(null);
    setModal(nextModal);
  }

  function closeModal() {
    if (busy) return;
    setModal(null);
    setModalErr('');
    setLookupResult(null);
  }

  async function handleConfirmDeposit(e) {
    e.preventDefault();
    setModalErr('');
    const amount = Math.floor(Number(String(amountInput).replace(/[,_\s]/g, '')));
    if (!Number.isFinite(amount) || amount <= 0) {
      setModalErr(fa ? 'لطفاً مبلغ معتبر وارد کنید.' : 'Enter a valid amount.');
      return;
    }
    if (amount > cashBalance) {
      setModalErr(
        fa
          ? 'موجودی کیف پول نقد کافی نیست. انتقال از حساب بانکی به گاوصندوق مجاز نیست.'
          : 'Not enough cash in wallet. Bank balance cannot be deposited into the safe.'
      );
      return;
    }
    setBusy(true);
    const res = await safeDepositCash(amount, fa);
    setBusy(false);
    if (!res.ok) {
      setModalErr(res.error);
      return;
    }
    setCashBalance(Number(res.data?.balance ?? cashBalance - amount));
    setSafeBalance(Number(res.data?.safe_balance ?? safeBalance + amount));
    setModal(null);
    setNotice({
      type: 'ok',
      text: fa
        ? `مبلغ $${formatMoney(amount, true)} از کیف پول نقد به گاوصندوق واریز شد.`
        : `Deposited $${amount.toLocaleString()} cash into your safe.`,
    });
    if (onChanged) await onChanged();
  }

  async function handleConfirmWithdraw(e) {
    e.preventDefault();
    setModalErr('');
    const amount = Math.floor(Number(String(amountInput).replace(/[,_\s]/g, '')));
    if (!Number.isFinite(amount) || amount <= 0) {
      setModalErr(fa ? 'لطفاً مبلغ معتبر وارد کنید.' : 'Enter a valid amount.');
      return;
    }
    if (amount > safeBalance) {
      setModalErr(fa ? 'موجودی پول داخل گاوصندوق کافی نیست.' : 'Insufficient safe balance.');
      return;
    }
    setBusy(true);
    const res = await safeWithdrawCash(amount, fa);
    setBusy(false);
    if (!res.ok) {
      setModalErr(res.error);
      return;
    }
    setCashBalance(Number(res.data?.balance ?? cashBalance + amount));
    setSafeBalance(Number(res.data?.safe_balance ?? safeBalance - amount));
    setModal(null);
    setNotice({
      type: 'ok',
      text: fa
        ? `مبلغ $${formatMoney(amount, true)} از گاوصندوق به کیف پول نقد برداشت شد.`
        : `Withdrew $${amount.toLocaleString()} to your cash wallet.`,
    });
    if (onChanged) await onChanged();
  }

  async function handleConfirmSell() {
    if (!modal?.item?.id) return;
    setModalErr('');
    const item = modal.item;
    setBusy(true);
    const res = await sellSafeJewelry(item.id, fa);
    setBusy(false);
    if (!res.ok) {
      setModalErr(res.error);
      return;
    }
    setJewelry((prev) => prev.filter((row) => row.id !== item.id));
    if (res.data?.balance != null) setCashBalance(Number(res.data.balance));
    setModal(null);
    setNotice({
      type: 'ok',
      text: fa
        ? `«${item.item_name}» فروخته شد و مبلغ $${formatMoney(item.price, true)} به حساب شما واریز گردید.`
        : `Sold "${item.item_name}" for $${Number(item.price).toLocaleString()}.`,
    });
    if (onChanged) await onChanged();
  }

  async function handleLookupRecipient() {
    const clean = usernameInput.trim().replace(/^@+/, '');
    if (!clean) {
      setLookupResult({ ok: false, error: fa ? 'نام کاربری مقصد را وارد کنید.' : 'Enter username.' });
      return;
    }
    setBusy(true);
    const res = await lookupPlayerByUsername(clean, fa);
    setBusy(false);
    setLookupResult(res);
  }

  async function handleConfirmTransfer(e) {
    e.preventDefault();
    if (!modal?.item?.id) return;
    const clean = usernameInput.trim().replace(/^@+/, '');
    if (!clean) {
      setLookupResult({ ok: false, error: fa ? 'نام کاربری مقصد را وارد کنید.' : 'Enter recipient username.' });
      return;
    }
    const item = modal.item;
    setBusy(true);
    const res = await transferSafeJewelry(item.id, clean, fa);
    setBusy(false);
    if (!res.ok) {
      setLookupResult({ ok: false, error: res.error });
      return;
    }
    setJewelry((prev) => prev.filter((row) => row.id !== item.id));
    setModal(null);
    setNotice({
      type: 'ok',
      text: fa
        ? `«${item.item_name}» با موفقیت به @${res.data?.recipient_username || clean} منتقل شد.`
        : `Transferred "${item.item_name}" to @${res.data?.recipient_username || clean}.`,
    });
    if (onChanged) await onChanged();
  }

  if (!userId) {
    return (
      <p className="mf-mini-status">
        {fa ? 'برای مشاهده و مدیریت گاوصندوق وارد حساب کاربری شوید.' : 'Sign in to access your safe.'}
      </p>
    );
  }

  const maxCash = modal?.kind === 'deposit' ? cashBalance : safeBalance;

  return (
    <div className="nx-safe-root" dir={fa ? 'rtl' : 'ltr'}>
      <div className="nx-safe-topbar">
        <span className="nx-safe-rule-pill">
          <span className="nx-safe-rule-dot" aria-hidden="true" />
          {fa
            ? 'واریز و برداشت گاوصندوق فقط از/به کیف پول نقد انجام می‌شود'
            : 'Safe cash moves strictly to/from your cash wallet'}
        </span>
        <div className="nx-safe-topbar-stats">
          <span className="nx-safe-mini-pill">
            {fa ? 'کیف پول نقد:' : 'Cash:'}{' '}
            <strong><bdi dir="ltr">${formatMoney(cashBalance, fa)}</bdi></strong>
          </span>
          <span className="nx-safe-mini-pill is-gold">
            {fa ? 'جواهرات:' : 'Jewelry:'}{' '}
            <strong>{formatMoney(jewelry.length, fa)}</strong>
          </span>
        </div>
      </div>

      {migrationMissing && (
        <div className="nx-safe-notice is-warn">
          {fa
            ? 'برای فعال‌سازی کامل واریز/برداشت نقدی گاوصندوق و فروش/انتقال جواهرات، فایل مایگریشن 20261224180000_safe_vault_and_jewelry_v1.sql را در Supabase اجرا کنید.'
            : 'Run migration 20261224180000_safe_vault_and_jewelry_v1.sql in Supabase to enable safe transactions.'}
        </div>
      )}

      {notice && (
        <div className={`nx-safe-notice ${notice.type === 'ok' ? 'is-ok' : notice.type === 'warn' ? 'is-warn' : 'is-err'}`}>
          {notice.text}
        </div>
      )}

      <div className="nx-safe-grid">
        {/* BOX 1: Money Box — ALWAYS the first box */}
        <article className="nx-safe-card is-cash" aria-label={fa ? 'باکس پول نقد گاوصندوق' : 'Safe Cash Box'}>
          <div className="nx-safe-card-media">
            <img src="/management/safe-cash.jpg" alt={fa ? 'پول نقد گاوصندوق' : 'Cash Vault'} />
            <span className="nx-safe-card-badge">{fa ? 'باکس اول · فقط نقد' : 'Box 1 · Cash Only'}</span>
            <span className="nx-safe-card-icon-chip" aria-hidden="true">💵</span>
          </div>
          <div className="nx-safe-card-body">
            <h3 className="nx-safe-card-title">{fa ? 'پول نقد گاوصندوق' : 'Safe Cash'}</h3>
            <div className="nx-safe-card-value-row">
              <span className="nx-safe-card-value-label">{fa ? 'مقدار نگهداری‌شده' : 'Stored'}</span>
              <span className="nx-safe-card-value">
                <bdi dir="ltr">${formatMoney(safeBalance, fa)}</bdi>
              </span>
            </div>
            <div className="nx-safe-card-actions">
              <button
                type="button"
                className="nx-safe-btn is-deposit"
                onClick={() => openModal({ kind: 'deposit' })}
              >
                {fa ? 'واریز' : 'Deposit'}
              </button>
              <button
                type="button"
                className="nx-safe-btn is-withdraw"
                onClick={() => openModal({ kind: 'withdraw' })}
              >
                {fa ? 'برداشت' : 'Withdraw'}
              </button>
            </div>
          </div>
        </article>

        {/* JEWELRY BOXES — one dedicated box per jewelry item */}
        {jewelry.map((item) => (
          <article className="nx-safe-card" key={item.id} aria-label={item.item_name}>
            <div className="nx-safe-card-media">
              <img src="/management/safe-jewelry.jpg" alt={item.item_name} />
              <span className="nx-safe-card-badge">{fa ? 'جواهر' : 'Jewelry'}</span>
              <span className="nx-safe-card-icon-chip" aria-hidden="true">
                {getJewelryEmoji(item.item_key, item.item_name)}
              </span>
            </div>
            <div className="nx-safe-card-body">
              <h3 className="nx-safe-card-title" title={item.item_name}>
                {item.item_name}
              </h3>
              <div className="nx-safe-card-value-row">
                <span className="nx-safe-card-value-label">{fa ? 'قیمت آیتم' : 'Value'}</span>
                <span className="nx-safe-card-value">
                  <bdi dir="ltr">${formatMoney(item.price, fa)}</bdi>
                </span>
              </div>
              <div className="nx-safe-card-actions">
                <button
                  type="button"
                  className="nx-safe-btn is-sell"
                  onClick={() => openModal({ kind: 'sell', item })}
                >
                  {fa ? 'فروش' : 'Sell'}
                </button>
                <button
                  type="button"
                  className="nx-safe-btn is-transfer"
                  onClick={() => openModal({ kind: 'transfer', item })}
                >
                  {fa ? 'انتقال به شخص' : 'Transfer'}
                </button>
              </div>
            </div>
          </article>
        ))}

        {!loading && jewelry.length === 0 && (
          <div className="nx-safe-empty-jewelry">
            <strong>{fa ? 'هنوز جواهری در گاوصندوق نیست' : 'No jewelry stored yet'}</strong>
            <span>
              {fa
                ? 'با خرید جواهرات از فروشگاه‌های شهر، هر جواهر به‌صورت یک باکس مجزا در این قسمت قرار می‌گیرد.'
                : 'Purchased jewelry will appear here as individual boxes.'}
            </span>
          </div>
        )}
      </div>

      <div className="nx-safe-footer">
        <span className="nx-safe-footer-note">
          {loading
            ? (fa ? 'در حال به‌روزرسانی گاوصندوق…' : 'Syncing safe…')
            : (fa ? 'هر واریز نقدی به همان باکس اول اضافه می‌شود.' : 'Repeated cash deposits accumulate into Box 1.')}
        </span>
        {onOpenMobileBank && (
          <button type="button" className="nx-safe-bank-link" onClick={onOpenMobileBank}>
            📱 {fa ? 'همراه بانک ۲۴ ساعته' : '24/7 Mobile Banking'}
          </button>
        )}
      </div>

      {modal && typeof document !== 'undefined' && createPortal(
        <>
          {/* DEPOSIT / WITHDRAW POPUP */}
          {(modal.kind === 'deposit' || modal.kind === 'withdraw') && (
            <div
              className="nx-safe-modal-backdrop"
              role="presentation"
              onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}
            >
              <form
                className="nx-safe-modal"
                role="dialog"
                aria-modal="true"
                dir={fa ? 'rtl' : 'ltr'}
                onSubmit={modal.kind === 'deposit' ? handleConfirmDeposit : handleConfirmWithdraw}
              >
                <div className="nx-safe-modal-head">
                  <h3>
                    {modal.kind === 'deposit'
                      ? (fa ? 'واریز پول نقد به گاوصندوق' : 'Deposit Cash to Safe')
                      : (fa ? 'برداشت پول از گاوصندوق' : 'Withdraw Cash from Safe')}
                  </h3>
                  <button type="button" className="nx-safe-modal-close" onClick={closeModal} aria-label={fa ? 'بستن' : 'Close'}>×</button>
                </div>

                <div className="nx-safe-modal-info">
                  <div className="nx-safe-modal-info-row">
                    <span>{fa ? 'موجودی کیف پول نقد:' : 'Cash wallet:'}</span>
                    <strong><bdi dir="ltr">${formatMoney(cashBalance, fa)}</bdi></strong>
                  </div>
                  <div className="nx-safe-modal-info-row">
                    <span>{fa ? 'موجودی فعلی گاوصندوق:' : 'Safe cash:'}</span>
                    <strong><bdi dir="ltr">${formatMoney(safeBalance, fa)}</bdi></strong>
                  </div>
                </div>

                <div className="nx-safe-modal-warn">
                  {modal.kind === 'deposit'
                    ? (fa ? 'مبدأ فقط کیف پول نقد است؛ پول از حساب بانکی به گاوصندوق منتقل نمی‌شود.' : 'Source is strictly your cash wallet, never bank balance.')
                    : (fa ? 'مقصد برداشت فقط کیف پول نقد است.' : 'Destination is strictly your cash wallet.')}
                </div>

                <div className="nx-safe-field">
                  <label htmlFor="nx-safe-amount-input">
                    {modal.kind === 'deposit'
                      ? (fa ? 'مبلغ واریز (دلار نقد)' : 'Deposit amount ($)')
                      : (fa ? 'مبلغ برداشت (دلار نقد)' : 'Withdraw amount ($)')}
                  </label>
                  <input
                    id="nx-safe-amount-input"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    className="nx-safe-input"
                    placeholder={fa ? 'مثال: 1000' : 'e.g. 1000'}
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      if (modalErr) setModalErr('');
                    }}
                    autoFocus
                  />
                  <div className="nx-safe-quick-row">
                    {[0.25, 0.5, 0.75, 1].map((pct) => {
                      const val = Math.floor(maxCash * pct);
                      return (
                        <button
                          key={pct}
                          type="button"
                          className="nx-safe-quick-chip"
                          onClick={() => {
                            setAmountInput(val > 0 ? String(val) : '');
                            if (modalErr) setModalErr('');
                          }}
                        >
                          {pct === 1 ? (fa ? 'همه' : 'MAX') : `${Math.round(pct * 100)}%`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {modalErr && <div className="nx-safe-lookup-box is-err">{modalErr}</div>}

                <div className="nx-safe-modal-actions">
                  <button
                    type="submit"
                    disabled={busy}
                    className={`nx-safe-btn ${modal.kind === 'deposit' ? 'is-deposit' : 'is-withdraw'}`}
                  >
                    {busy
                      ? (fa ? 'در حال ثبت…' : 'Processing…')
                      : modal.kind === 'deposit'
                        ? (fa ? 'تأیید واریز' : 'Confirm Deposit')
                        : (fa ? 'تأیید برداشت' : 'Confirm Withdraw')}
                  </button>
                  <button type="button" className="nx-safe-btn is-ghost" onClick={closeModal} disabled={busy}>
                    {fa ? 'انصراف' : 'Cancel'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SELL JEWELRY CONFIRM POPUP */}
          {modal.kind === 'sell' && modal.item && (
            <div
              className="nx-safe-modal-backdrop"
              role="presentation"
              onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}
            >
              <div className="nx-safe-modal" role="dialog" aria-modal="true" dir={fa ? 'rtl' : 'ltr'}>
                <div className="nx-safe-modal-head">
                  <h3>{fa ? 'تأیید فروش جواهر' : 'Confirm Jewelry Sale'}</h3>
                  <button type="button" className="nx-safe-modal-close" onClick={closeModal} aria-label={fa ? 'بستن' : 'Close'}>×</button>
                </div>

                <div className="nx-safe-modal-info">
                  <div className="nx-safe-modal-info-row">
                    <span>{fa ? 'نوع جواهر:' : 'Item:'}</span>
                    <strong>{getJewelryEmoji(modal.item.item_key, modal.item.item_name)} {modal.item.item_name}</strong>
                  </div>
                  <div className="nx-safe-modal-info-row">
                    <span>{fa ? 'مبلغ واریزی به حساب:' : 'Payout:'}</span>
                    <strong><bdi dir="ltr">${formatMoney(modal.item.price, fa)}</bdi></strong>
                  </div>
                </div>

                <div className="nx-safe-modal-warn">
                  {fa
                    ? 'پس از تأیید، این جواهر از گاوصندوق حذف شده و مبلغ آن به حساب شما واریز می‌شود.'
                    : 'This jewelry item will be removed and its value credited to your balance.'}
                </div>

                {modalErr && <div className="nx-safe-lookup-box is-err">{modalErr}</div>}

                <div className="nx-safe-modal-actions">
                  <button type="button" className="nx-safe-btn is-sell" onClick={handleConfirmSell} disabled={busy}>
                    {busy ? (fa ? 'در حال فروش…' : 'Selling…') : (fa ? 'تأیید فروش' : 'Confirm Sale')}
                  </button>
                  <button type="button" className="nx-safe-btn is-ghost" onClick={closeModal} disabled={busy}>
                    {fa ? 'انصراف' : 'Cancel'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TRANSFER JEWELRY BY USERNAME POPUP */}
          {modal.kind === 'transfer' && modal.item && (
            <div
              className="nx-safe-modal-backdrop"
              role="presentation"
              onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}
            >
              <form
                className="nx-safe-modal"
                role="dialog"
                aria-modal="true"
                dir={fa ? 'rtl' : 'ltr'}
                onSubmit={handleConfirmTransfer}
              >
                <div className="nx-safe-modal-head">
                  <h3>{fa ? 'انتقال جواهر به شخص' : 'Transfer Jewelry'}</h3>
                  <button type="button" className="nx-safe-modal-close" onClick={closeModal} aria-label={fa ? 'بستن' : 'Close'}>×</button>
                </div>

                <div className="nx-safe-modal-info">
                  <div className="nx-safe-modal-info-row">
                    <span>{fa ? 'آیتم انتخاب‌شده:' : 'Selected item:'}</span>
                    <strong>{getJewelryEmoji(modal.item.item_key, modal.item.item_name)} {modal.item.item_name}</strong>
                  </div>
                  <div className="nx-safe-modal-info-row">
                    <span>{fa ? 'ارزش آیتم:' : 'Value:'}</span>
                    <strong><bdi dir="ltr">${formatMoney(modal.item.price, fa)}</bdi></strong>
                  </div>
                </div>

                <div className="nx-safe-field">
                  <label htmlFor="nx-safe-recipient-input">
                    {fa ? 'نام کاربری بازیکن مقصد (Username)' : 'Recipient username'}
                  </label>
                  <div className="nx-safe-input-row">
                    <input
                      id="nx-safe-recipient-input"
                      type="text"
                      className="nx-safe-input"
                      placeholder="username"
                      value={usernameInput}
                      onChange={(e) => {
                        setUsernameInput(e.target.value);
                        if (lookupResult) setLookupResult(null);
                      }}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="nx-safe-btn is-transfer"
                      style={{ flexShrink: 0, padding: '8px 10px' }}
                      onClick={handleLookupRecipient}
                      disabled={busy}
                    >
                      {fa ? 'بررسی' : 'Check'}
                    </button>
                  </div>
                </div>

                {lookupResult && (
                  <div className={`nx-safe-lookup-box ${lookupResult.ok ? '' : 'is-err'}`}>
                    {lookupResult.ok
                      ? (fa
                        ? `بازیکن یافت شد: ${lookupResult.data.full_name} (@${lookupResult.data.username})`
                        : `Found: ${lookupResult.data.full_name} (@${lookupResult.data.username})`)
                      : lookupResult.error}
                  </div>
                )}

                <div className="nx-safe-modal-actions">
                  <button type="submit" className="nx-safe-btn is-transfer" disabled={busy}>
                    {busy ? (fa ? 'در حال انتقال…' : 'Transferring…') : (fa ? 'تأیید انتقال' : 'Confirm Transfer')}
                  </button>
                  <button type="button" className="nx-safe-btn is-ghost" onClick={closeModal} disabled={busy}>
                    {fa ? 'انصراف' : 'Cancel'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </>,
        document.body
      )}
    </div>
  );
}

