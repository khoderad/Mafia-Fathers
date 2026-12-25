import { useCallback, useEffect, useState } from 'react';
import { formatMoney } from '../../services/playerData.js';
import {
  executeCryptoTrade,
  loadCryptoDashboard,
  transferCryptoUsd,
} from '../../services/mobileData.js';

const TIMEFRAMES = ['1H', '24H', '1W', '1M', '1Y'];
const COIN_SYM = { BTC: '₿', USDT: '₮', NC: 'NC' };

function SparkChart({ series = [], positive = true }) {
  const vals = series.map(Number).filter((n) => Number.isFinite(n));
  if (vals.length < 2) return null;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(max - min, min * 0.002, 0.0001);
  const w = 260;
  const h = 68;
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * w;
    const y = h - 6 - ((v - min) / span) * (h - 14);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = pts.join(' ');
  const area = `0,${h} ${line} ${w},${h}`;
  const color = positive ? '#22c55e' : '#ef4444';
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 68, display: 'block' }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="nxmCryptoGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.38" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#nxmCryptoGrad)" />
      <polyline points={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CryptoApp({ fa = true, onBackHome, onRefreshGame }) {
  const [subTab, setSubTab] = useState('dashboard'); // dashboard | wallet (single app!)
  const [timeframe, setTimeframe] = useState('24H');
  const [selectedSymbol, setSelectedSymbol] = useState('BTC');
  const [dash, setDash] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // Trade modal/sheet inline
  const [tradeSide, setTradeSide] = useState(null); // null | 'buy' | 'sell'
  const [tradeUsd, setTradeUsd] = useState('');
  const [useBank, setUseBank] = useState(true);

  // Wallet USD deposit/withdraw inline
  const [usdMoveDir, setUsdMoveDir] = useState(null); // null | 'deposit' | 'withdraw'
  const [usdMoveAmount, setUsdMoveAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (tf = timeframe) => {
    setLoading(true);
    const res = await loadCryptoDashboard(tf, fa);
    setLoading(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    setDash(res.data);
  }, [timeframe, fa]);

  useEffect(() => { refresh(timeframe); }, [timeframe, refresh]);

  const assets = dash?.assets || [];
  const activeCoin = assets.find((a) => a.symbol === selectedSymbol) || assets[0] || null;
  const pctPos = Number(activeCoin?.change_pct ?? 0) >= 0;

  async function handleConfirmTrade(e) {
    e.preventDefault();
    if (!activeCoin || !tradeSide || !tradeUsd || Number(tradeUsd) <= 0 || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await executeCryptoTrade({
      symbol: activeCoin.symbol,
      side: tradeSide,
      usdAmount: Number(tradeUsd),
      useBank,
    }, fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({
      type: 'ok',
      text: tradeSide === 'buy'
        ? (fa ? `خرید ${Number(res.data?.quantity || 0).toFixed(6)} ${activeCoin.symbol} با موفقیت انجام شد.` : 'Buy executed.')
        : (fa ? `فروش ${Number(res.data?.quantity || 0).toFixed(6)} ${activeCoin.symbol} انجام شد.` : 'Sell executed.'),
    });
    setTradeSide(null);
    setTradeUsd('');
    await refresh(timeframe);
    onRefreshGame?.();
  }

  async function handleUsdMove(e) {
    e.preventDefault();
    if (!usdMoveDir || !usdMoveAmount || Number(usdMoveAmount) <= 0 || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await transferCryptoUsd(usdMoveDir, Number(usdMoveAmount), fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({
      type: 'ok',
      text: usdMoveDir === 'deposit'
        ? (fa ? 'وجه از حساب بانکی به کیف پول دیجیتال واریز شد.' : 'Deposited.')
        : (fa ? 'وجه از کیف پول دیجیتال به حساب بانکی برداشت شد.' : 'Withdrawn.'),
    });
    setUsdMoveDir(null);
    setUsdMoveAmount('');
    await refresh(timeframe);
    onRefreshGame?.();
  }

  const fmtPrice = (p) => Number(p || 0).toLocaleString('en-US', {
    minimumFractionDigits: Number(p) < 10 ? 2 : 2,
    maximumFractionDigits: Number(p) < 10 ? 4 : 2,
  });

  return (
    <>
      <header className="nxm-app-head">
        <button type="button" className="nxm-back-btn" onClick={onBackHome}>
          ‹ {fa ? 'خانه' : 'Home'}
        </button>
        <h2>{subTab === 'wallet' ? (fa ? 'کیف پول دیجیتال' : 'Crypto Wallet') : (fa ? 'بازار ارز دیجیتال' : 'Crypto Market')}</h2>
        <span className="nxm-app-head-icon" aria-hidden="true">{subTab === 'wallet' ? '👛' : '📈'}</span>
      </header>

      <div className="nxm-app-body">
        {notice && <div className={`nxm-notice is-${notice.type}`}>{notice.text}</div>}

        {loading && !dash ? (
          <div className="nxm-empty">{fa ? 'در حال دریافت قیمت‌های زنده بازار…' : 'Loading live market…'}</div>
        ) : subTab === 'dashboard' ? (
          <>
            {/* Chart Card matching reference */}
            {activeCoin && (
              <section className="nxm-glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span className={`nxm-coin-badge is-${activeCoin.symbol}`}>{COIN_SYM[activeCoin.symbol] || activeCoin.symbol}</span>
                    <div>
                      <div style={{ fontSize: 9.5, color: '#94a3b8' }}>{fa ? activeCoin.name_fa : activeCoin.name_en} / {activeCoin.symbol}</div>
                      <b style={{ fontSize: 15, direction: 'ltr', display: 'block' }}>${fmtPrice(activeCoin.current_price)}</b>
                    </div>
                  </div>
                  <span style={{
                    padding: '2px 7px',
                    borderRadius: 999,
                    fontSize: 9.5,
                    fontWeight: 900,
                    direction: 'ltr',
                    color: pctPos ? '#bbf7d0' : '#fecaca',
                    background: pctPos ? 'rgba(22,163,74,0.28)' : 'rgba(220,38,38,0.28)',
                    border: `1px solid ${pctPos ? 'rgba(74,222,128,0.55)' : 'rgba(248,113,113,0.55)'}`,
                  }}>
                    {pctPos ? '+' : ''}{Number(activeCoin.change_pct || 0).toFixed(2)}%
                  </span>
                </div>

                <SparkChart series={activeCoin.history} positive={pctPos} />

                <div className="nxm-tf-row">
                  {TIMEFRAMES.map((tf) => (
                    <button key={tf} type="button" className={timeframe === tf ? 'active' : ''} onClick={() => setTimeframe(tf)}>
                      {tf}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button type="button" className="nxm-btn is-red" onClick={() => { setTradeSide('sell'); setTradeUsd(''); }}>
                    📉 {fa ? 'فروش' : 'Sell'}
                  </button>
                  <button type="button" className="nxm-btn is-green" onClick={() => { setTradeSide('buy'); setTradeUsd(''); }}>
                    📈 {fa ? 'خرید' : 'Buy'}
                  </button>
                </div>

                {tradeSide && (
                  <form onSubmit={handleConfirmTrade} style={{ paddingTop: 6, borderTop: '1px solid rgba(56,189,248,0.2)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ fontSize: 9.5, fontWeight: 800, color: tradeSide === 'buy' ? '#86efac' : '#fca5a5' }}>
                      {tradeSide === 'buy' ? (fa ? `خرید ${activeCoin.symbol}` : `Buy ${activeCoin.symbol}`) : (fa ? `فروش ${activeCoin.symbol}` : `Sell ${activeCoin.symbol}`)}
                      {' '}• {fa ? 'کارمزد ۰.۵٪' : '0.5% fee'}
                    </div>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      className="nxm-input"
                      placeholder={fa ? 'مبلغ معامله (دلار)' : 'Amount (USD)'}
                      value={tradeUsd}
                      onChange={(e) => setTradeUsd(e.target.value)}
                      required
                    />
                    {tradeSide === 'buy' && (
                      <label style={{ fontSize: 9, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <input type="checkbox" checked={useBank} onChange={(e) => setUseBank(e.target.checked)} />
                        <span>{fa ? `کسر مستقیم از حساب بانکی ($${formatMoney(dash?.bank_account_balance || 0, false)})` : 'Pay from bank'}</span>
                      </label>
                    )}
                    <div style={{ fontSize: 8.8, color: '#94a3b8' }}>
                      {fa
                        ? `مقدار برآوردی: ${(Number(tradeUsd || 0) / Number(activeCoin.current_price || 1)).toFixed(6)} ${activeCoin.symbol}`
                        : `Est.: ${(Number(tradeUsd || 0) / Number(activeCoin.current_price || 1)).toFixed(6)} ${activeCoin.symbol}`}
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button type="submit" className={`nxm-btn is-sm ${tradeSide === 'buy' ? 'is-green' : 'is-red'}`} style={{ flex: 1 }} disabled={busy}>
                        {busy ? '…' : (fa ? 'تأیید معامله' : 'Confirm')}
                      </button>
                      <button type="button" className="nxm-btn is-sm is-ghost" onClick={() => setTradeSide(null)}>
                        {fa ? 'لغو' : 'Cancel'}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {/* Coins List */}
            <div style={{ fontSize: 10.5, fontWeight: 900, color: '#94a3b8' }}>{fa ? 'ارزهای موجود' : 'Available Coins'}</div>
            {assets.map((coin) => {
              const pos = Number(coin.change_pct || 0) >= 0;
              return (
                <button
                  key={coin.symbol}
                  type="button"
                  className={`nxm-coin-row ${activeCoin?.symbol === coin.symbol ? 'active' : ''}`}
                  onClick={() => { setSelectedSymbol(coin.symbol); setTradeSide(null); }}
                >
                  <span className={`nxm-coin-badge is-${coin.symbol}`}>{COIN_SYM[coin.symbol] || coin.symbol}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 11, display: 'block' }}>{fa ? coin.name_fa : coin.name_en}</b>
                    <small style={{ fontSize: 8.8, color: '#94a3b8' }}>{coin.symbol}</small>
                  </div>
                  <div style={{ textAlign: 'end', direction: 'ltr' }}>
                    <b style={{ fontSize: 11, display: 'block' }}>${fmtPrice(coin.current_price)}</b>
                    <small style={{ fontSize: 8.8, color: pos ? '#4ade80' : '#f87171', fontWeight: 800 }}>
                      {pos ? '+' : ''}{Number(coin.change_pct || 0).toFixed(2)}%
                    </small>
                  </div>
                </button>
              );
            })}
          </>
        ) : (
          /* Wallet Sub-view matching ارز_دیجیتال.webp */
          <>
            <section className="nxm-bank-card" style={{ textAlign: 'center', alignItems: 'center' }}>
              <small style={{ fontSize: 10, color: '#94a3b8' }}>👛 {fa ? 'موجودی کل ولت' : 'Total Portfolio'}</small>
              <div className="nxm-bank-bal" style={{ fontSize: 23, direction: 'ltr' }}>
                ${fmtPrice(dash?.portfolio_usd || 0)}
              </div>
              <small style={{ fontSize: 9.5, fontWeight: 800, color: Number(dash?.portfolio_change_usd || 0) >= 0 ? '#4ade80' : '#f87171' }}>
                ({Number(dash?.portfolio_change_usd || 0) >= 0 ? '+' : ''}${fmtPrice(dash?.portfolio_change_usd || 0)}) {Number(dash?.portfolio_change_pct || 0) >= 0 ? '+' : ''}{Number(dash?.portfolio_change_pct || 0).toFixed(2)}% {fa ? 'امروز' : 'today'}
              </small>
              <small style={{ fontSize: 8.8, color: '#7dd3fc' }}>
                {fa ? `ذخیره دلاری ولت: $${fmtPrice(dash?.crypto_usd_balance || 0)} • بانک: $${formatMoney(dash?.bank_account_balance || 0, false)}` : `USD Reserve: $${fmtPrice(dash?.crypto_usd_balance || 0)}`}
              </small>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, width: '100%', marginTop: 4 }}>
                <button type="button" className="nxm-btn is-sm is-ghost" onClick={() => { setUsdMoveDir('withdraw'); setUsdMoveAmount(''); }}>
                  {fa ? 'برداشت' : 'Withdraw'}
                </button>
                <button type="button" className="nxm-btn is-sm" onClick={() => { setUsdMoveDir('deposit'); setUsdMoveAmount(''); }}>
                  {fa ? 'واریز' : 'Deposit'}
                </button>
              </div>
              {usdMoveDir && (
                <form onSubmit={handleUsdMove} style={{ display: 'flex', gap: 5, width: '100%', marginTop: 5 }}>
                  <input type="number" min="1" className="nxm-input" placeholder={fa ? 'مبلغ ($)' : 'USD'} value={usdMoveAmount} onChange={(e) => setUsdMoveAmount(e.target.value)} required />
                  <button type="submit" className="nxm-btn is-sm is-green" disabled={busy}>{busy ? '…' : (fa ? 'تأیید' : 'OK')}</button>
                  <button type="button" className="nxm-btn is-sm is-ghost" onClick={() => setUsdMoveDir(null)}>×</button>
                </form>
              )}
            </section>

            <div style={{ fontSize: 10.5, fontWeight: 900, color: '#94a3b8' }}>{fa ? 'دارایی‌های شما' : 'Your Assets'}</div>
            {assets.map((coin) => (
              <div key={coin.symbol} className="nxm-coin-row" style={{ cursor: 'pointer' }} onClick={() => { setSelectedSymbol(coin.symbol); setSubTab('dashboard'); }}>
                <span className={`nxm-coin-badge is-${coin.symbol}`}>{COIN_SYM[coin.symbol] || coin.symbol}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontSize: 11, display: 'block' }}>{fa ? coin.name_fa : coin.name_en}</b>
                  <small style={{ fontSize: 8.8, color: '#94a3b8' }}>{coin.symbol}</small>
                </div>
                <div style={{ textAlign: 'end', direction: 'ltr' }}>
                  <b style={{ fontSize: 10.5, display: 'block' }}>{Number(coin.holding_qty || 0).toFixed(coin.symbol === 'BTC' ? 4 : 2)} {coin.symbol}</b>
                  <small style={{ fontSize: 9, color: '#e2e8f0', display: 'block' }}>${fmtPrice(coin.holding_usd || 0)}</small>
                  <small style={{ fontSize: 8, color: '#94a3b8' }}>{fa ? 'قیمت:' : 'Price:'} ${fmtPrice(coin.current_price)}</small>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Internal 2-tab bar matching reference images */}
      <nav className="nxm-crypto-tabs" aria-label={fa ? 'بخش‌های ارز دیجیتال' : 'Crypto sections'}>
        <button type="button" className={subTab === 'wallet' ? 'active' : ''} onClick={() => setSubTab('wallet')}>
          <span>👛</span>
          <span>{fa ? 'ولت' : 'Wallet'}</span>
        </button>
        <button type="button" className={subTab === 'dashboard' ? 'active' : ''} onClick={() => setSubTab('dashboard')}>
          <span>📊</span>
          <span>{fa ? 'داشبورد' : 'Dashboard'}</span>
        </button>
      </nav>
    </>
  );
}
