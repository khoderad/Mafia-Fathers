import { useCallback, useEffect, useState } from 'react';
import { formatMoney } from '../../services/playerData.js';
import {
  formatRelativeFa,
  loadMobileBankDashboard,
  lookupBankAccount,
  submitMobileBankTransfer,
} from '../../services/mobileData.js';

const TX_META = {
  transfer_in: { labelFa: 'دریافت وجه', labelEn: 'Incoming', dir: 'in' },
  transfer_out: { labelFa: 'انتقال وجه', labelEn: 'Transfer Out', dir: 'out' },
  deposit: { labelFa: 'واریز به حساب', labelEn: 'Deposit', dir: 'in' },
  withdrawal: { labelFa: 'برداشت از حساب', labelEn: 'Withdrawal', dir: 'out' },
  salary: { labelFa: 'واریز حقوق • دستمزد', labelEn: 'Salary', dir: 'in' },
  investment_open: { labelFa: 'سرمایه‌گذاری', labelEn: 'Investment', dir: 'out' },
  investment_payout: { labelFa: 'سود سرمایه‌گذاری', labelEn: 'Payout', dir: 'in' },
  market_buy: { labelFa: 'خرید از بازار آگهی', labelEn: 'Market Buy', dir: 'out' },
  market_sell: { labelFa: 'فروش در بازار آگهی', labelEn: 'Market Sell', dir: 'in' },
  crypto_deposit: { labelFa: 'انتقال به کیف پول کریپتو', labelEn: 'Crypto Deposit', dir: 'out' },
  crypto_withdraw: { labelFa: 'برداشت از کیف پول کریپتو', labelEn: 'Crypto Withdraw', dir: 'in' },
  fee: { labelFa: 'کارمزد انتقال وجه', labelEn: 'Fee', dir: 'out' },
};

export default function BankApp({ fa = true, onBackHome, onRefreshGame }) {
  const [dash, setDash] = useState(null);
  const [showAllTx, setShowAllTx] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const [acctInput, setAcctInput] = useState('');
  const [recipient, setRecipient] = useState(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [amountInput, setAmountInput] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (all = showAllTx) => {
    setLoading(true);
    const res = await loadMobileBankDashboard(all ? 50 : 5, fa);
    setLoading(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    setDash(res.data);
  }, [showAllTx, fa]);

  useEffect(() => { refresh(showAllTx); }, [showAllTx, refresh]);

  // Debounced 6-digit account lookup
  useEffect(() => {
    const clean = acctInput.replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      setRecipient(null);
      setConfirmStep(false);
      return undefined;
    }
    let alive = true;
    setLookupBusy(true);
    const t = setTimeout(async () => {
      const res = await lookupBankAccount(clean, fa);
      if (!alive) return;
      setLookupBusy(false);
      setRecipient(res.ok ? res.data : { error: res.error });
    }, 320);
    return () => { alive = false; clearTimeout(t); };
  }, [acctInput, fa]);

  const parsedAmount = Math.floor(Number(String(amountInput).replace(/[,_\s]/g, '')) || 0);
  const estFee = parsedAmount > 0 ? Math.max(1, Math.ceil(parsedAmount * 0.01)) : 0;
  const estTotal = parsedAmount + estFee;

  async function handleConfirmTransfer() {
    if (busy || !recipient || recipient.error || parsedAmount <= 0) return;
    setBusy(true);
    setNotice(null);
    const res = await submitMobileBankTransfer(acctInput.replace(/\D/g, '').slice(0, 6), parsedAmount, fa);
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error });
      setConfirmStep(false);
      return;
    }
    const feePaid = Number(res.data?.fee ?? 0);
    setNotice({
      type: 'ok',
      text: fa
        ? `مبلغ $${formatMoney(parsedAmount, true)} منتقل شد (کارمزد: $${formatMoney(feePaid, true)}).`
        : `Transferred $${parsedAmount.toLocaleString()} (Fee: $${feePaid}).`,
    });
    setAcctInput('');
    setAmountInput('');
    setRecipient(null);
    setConfirmStep(false);
    await refresh(showAllTx);
    onRefreshGame?.();
  }

  return (
    <>
      <header className="nxm-app-head">
        <button type="button" className="nxm-back-btn" onClick={onBackHome}>
          ‹ {fa ? 'خانه' : 'Home'}
        </button>
        <h2>{fa ? 'همراه بانک' : 'Nexora Bank'}</h2>
        <span className="nxm-app-head-icon" aria-hidden="true">🏦</span>
      </header>
      <div className="nxm-app-body">
        {notice && <div className={`nxm-notice is-${notice.type}`}>{notice.text}</div>}

        {/* Luxury Bank Card */}
        <section className="nxm-bank-card">
          <div className="nxm-bank-card-top">
            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: '#e0f2fe' }}>نکسورا بانک • NEXORA BANK</div>
              <small style={{ fontSize: 9, color: '#7dd3fc', direction: 'ltr', display: 'block' }}>
                {fa ? 'شماره حساب:' : 'Account:'} {dash?.bank_account_number || '—'}
              </small>
            </div>
            <div className="nxm-bank-chip" aria-hidden="true" />
          </div>
          <div>
            <small style={{ fontSize: 9, color: '#94a3b8' }}>{fa ? 'موجودی حساب:' : 'Available Balance:'}</small>
            <div className="nxm-bank-bal">
              {loading && !dash ? '…' : `${formatMoney(dash?.bank_account_balance || 0, fa)} ${fa ? 'دلار' : 'USD'}`}
            </div>
            <small style={{ fontSize: 8.5, color: '#7dd3fc' }}>
              {dash?.account_holder || '—'} • {fa ? 'قابل برداشت' : 'Available'}
            </small>
          </div>
        </section>

        {/* Transfer Section */}
        <section className="nxm-glass-card">
          <b style={{ fontSize: 11.5 }}>{fa ? 'انتقال وجه' : 'Transfer Funds'}</b>
          <label style={{ fontSize: 9.2, color: '#94a3b8' }}>
            {fa ? 'شماره حساب مقصد (۶ رقم):' : 'Destination Account (6 digits):'}
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              dir="ltr"
              className="nxm-input"
              style={{ marginTop: 3 }}
              placeholder="274910"
              value={acctInput}
              onChange={(e) => { setAcctInput(e.target.value.replace(/\D/g, '').slice(0, 6)); setConfirmStep(false); }}
            />
          </label>
          {lookupBusy && <small style={{ fontSize: 9, color: '#fde68a' }}>{fa ? 'در حال استعلام نام صاحب حساب…' : 'Looking up account…'}</small>}
          {recipient && !recipient.error && (
            <div style={{ fontSize: 9.5, color: '#4ade80', fontWeight: 800 }}>
              ✓ {fa ? `نام بازیکن: ${recipient.full_name || recipient.username}` : `Recipient: ${recipient.username}`}
            </div>
          )}
          {recipient?.error && <small style={{ fontSize: 9, color: '#fca5a5' }}>{recipient.error}</small>}

          <label style={{ fontSize: 9.2, color: '#94a3b8' }}>
            {fa ? 'مبلغ انتقال (دلار):' : 'Amount (USD):'}
            <input
              type="number"
              min="1"
              dir="ltr"
              className="nxm-input"
              style={{ marginTop: 3 }}
              placeholder="15000"
              value={amountInput}
              onChange={(e) => { setAmountInput(e.target.value); setConfirmStep(false); }}
            />
          </label>

          {parsedAmount > 0 && (
            <div style={{ fontSize: 8.8, color: '#cbd5e1', display: 'flex', justifyContent: 'space-between' }}>
              <span>{fa ? `کارمزد برآوردی (درون‌فمیلی رایگان): $${formatMoney(estFee, true)}` : `Est. fee: $${estFee}`}</span>
              <span>{fa ? `مبلغ نهایی: $${formatMoney(estTotal, true)}` : `Total: $${estTotal}`}</span>
            </div>
          )}

          {!confirmStep ? (
            <button
              type="button"
              className="nxm-btn"
              disabled={busy || !recipient || Boolean(recipient.error) || parsedAmount <= 0}
              onClick={() => setConfirmStep(true)}
            >
              ⇄ {fa ? 'تأیید و انتقال وجه' : 'Continue Transfer'}
            </button>
          ) : (
            <div className="nxm-notice is-warn" style={{ textAlign: 'start', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>
                {fa
                  ? `آیا انتقال $${formatMoney(parsedAmount, true)} به «${recipient?.full_name || recipient?.username}» (${acctInput}) را تأیید می‌کنید؟`
                  : `Confirm transfer of $${parsedAmount} to ${recipient?.username}?`}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="nxm-btn is-green is-sm" style={{ flex: 1 }} disabled={busy} onClick={handleConfirmTransfer}>
                  {busy ? '…' : (fa ? 'بله، انتقال انجام شود' : 'Confirm')}
                </button>
                <button type="button" className="nxm-btn is-ghost is-sm" onClick={() => setConfirmStep(false)}>
                  {fa ? 'انصراف' : 'Cancel'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="nxm-glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b style={{ fontSize: 11 }}>{showAllTx ? (fa ? 'تاریخچه کامل تراکنش‌ها' : 'Full History') : (fa ? '۵ تراکنش اخیر' : 'Recent 5 Transactions')}</b>
            <button type="button" className="nxm-btn is-sm is-ghost" onClick={() => setShowAllTx((v) => !v)}>
              {showAllTx ? (fa ? '۵ مورد اخیر' : 'Recent 5') : (fa ? 'همه تراکنش‌ها' : 'View All')}
            </button>
          </div>
          {!dash?.transactions?.length ? (
            <div className="nxm-empty" style={{ padding: 12 }}>{fa ? 'هنوز تراکنش بانکی ثبت نشده است.' : 'No transactions yet.'}</div>
          ) : (
            dash.transactions.map((tx) => {
              const meta = TX_META[tx.transaction_type] || { labelFa: tx.transaction_type, labelEn: tx.transaction_type, dir: Number(tx.amount) >= 0 ? 'in' : 'out' };
              const isIn = Number(tx.amount) >= 0;
              return (
                <div key={tx.id} className="nxm-tx-row">
                  <span className={`nxm-tx-arrow ${isIn ? 'is-in' : 'is-out'}`}>{isIn ? '↙' : '↗'}</span>
                  <div className="nxm-tx-info">
                    <b>
                      {fa ? meta.labelFa : meta.labelEn}
                      {tx.counterparty ? ` • ${tx.counterparty}` : ''}
                    </b>
                    <small>{formatRelativeFa(tx.created_at, fa)}</small>
                  </div>
                  <span className={`nxm-tx-amt ${isIn ? 'is-in' : 'is-out'}`}>
                    {isIn ? '+' : '-'}${formatMoney(Math.abs(Number(tx.amount || 0)), false)}
                  </span>
                </div>
              );
            })
          )}
        </section>
      </div>
    </>
  );
}
