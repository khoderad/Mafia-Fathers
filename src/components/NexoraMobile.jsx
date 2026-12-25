import { useEffect, useState } from 'react';
import { MOBILE_APPS, formatTehranTime } from '../services/mobileData.js';
import ContactsApp from './mobile/ContactsApp.jsx';
import NotificationsApp from './mobile/NotificationsApp.jsx';
import BankApp from './mobile/BankApp.jsx';
import MarketApp from './mobile/MarketApp.jsx';
import CryptoApp from './mobile/CryptoApp.jsx';
import '../nexora-mobile.css';

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zm-7-3a2 2 0 1 1 4 0v3h-4V7z" />
    </svg>
  );
}

export default function NexoraMobile({
  open,
  initialApp = 'home',
  session,
  playerLevel = 1,
  unreadNotifications = 0,
  ownedProperties = [],
  ownedVehicles = [],
  fa = true,
  onClose,
  onOpenProfile,
  onUnreadChange,
  onRefreshGame,
}) {
  const [activeApp, setActiveApp] = useState(initialApp || 'home');
  const [tehranClock, setTehranClock] = useState(() => formatTehranTime(new Date()));
  const [dmPeer, setDmPeer] = useState(null);
  const [lockNotice, setLockNotice] = useState('');

  const userId = session?.user?.id || null;
  const lvl = Math.max(1, Number(playerLevel || 1));

  useEffect(() => {
    if (!open) return;
    setLockNotice('');
    if (initialApp && initialApp !== 'home') {
      const target = MOBILE_APPS.find((a) => a.id === initialApp);
      if (target && lvl >= target.minLevel) setActiveApp(initialApp);
      else setActiveApp('home');
    } else {
      setActiveApp('home');
    }
  }, [open, initialApp, lvl]);

  // Live Asia/Tehran clock
  useEffect(() => {
    if (!open) return undefined;
    setTehranClock(formatTehranTime(new Date()));
    const t = setInterval(() => setTehranClock(formatTehranTime(new Date())), 15000);
    return () => clearInterval(t);
  }, [open]);

  if (!open) return null;

  function openApp(app) {
    setLockNotice('');
    if (app.minLevel > 0 && lvl < app.minLevel) {
      setLockNotice(
        fa
          ? `برنامه «${app.titleFa}» در سطح ${app.minLevel.toLocaleString('fa-IR')} باز می‌شود.`
          : `${app.titleEn} unlocks at LV. ${app.minLevel}+.`
      );
      return;
    }
    setDmPeer(null);
    setActiveApp(app.id);
  }

  function renderAppTile(app) {
    const isLocked = app.minLevel > 0 && lvl < app.minLevel;
    return (
      <button
        key={app.id}
        type="button"
        className={`nxm-app-tile ${isLocked ? 'is-locked' : ''}`}
        disabled={isLocked}
        onClick={() => openApp(app)}
        aria-label={isLocked ? `${fa ? app.titleFa : app.titleEn} (LV. ${app.minLevel}+)` : (fa ? app.titleFa : app.titleEn)}
      >
        <div className="nxm-app-icon-box">
          <div className="nxm-app-icon-clip">
            <img src={app.icon} alt={fa ? app.titleFa : app.titleEn} />
            {isLocked && (
              <div className="nxm-app-lock-overlay"><LockIcon /></div>
            )}
          </div>
          {isLocked && (
            <span className="nxm-app-lvl-badge">Lv. {app.minLevel}+</span>
          )}
          {!isLocked && app.id === 'notifications' && unreadNotifications > 0 && (
            <span className="nxm-app-unread-badge">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>
          )}
        </div>
        <span className="nxm-app-title">{fa ? app.titleFa : app.titleEn}</span>
      </button>
    );
  }

  const bySlot = (r, c) => MOBILE_APPS.find((a) => a.row === r && a.col === c);

  return (
    <div
      className="nxm-overlay"
      role="presentation"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div className="nxm-device-wrap">
        <div className="nxm-phone-frame" role="dialog" aria-modal="true" aria-label="NEXORA MOBILE">
          <div className={`nxm-screen ${activeApp === 'home' ? 'is-home' : ''}`}>
            {/* Live Status Bar (Asia/Tehran time + Dynamic Island + Signal/Wi-Fi/Battery) */}
            <div className="nxm-statusbar">
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <span>{tehranClock}</span>
                {unreadNotifications > 0 && (
                  <span className="nxm-status-notif-dot" title={fa ? 'اعلان خوانده‌نشده' : 'Unread'}>
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </div>
              <div className="nxm-island" aria-hidden="true">
                <span className="nxm-island-cam" />
              </div>
              <div className="nxm-status-icons" aria-hidden="true">
                <span className="nxm-signal"><i /><i /><i /><i /></span>
                <span>ᯤ</span>
                <span className="nxm-battery">89</span>
              </div>
            </div>

            {activeApp === 'home' ? (
              <>
                <div className="nxm-home-brand">
                  <span className="nxm-home-brand-shield" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3z" />
                    </svg>
                  </span>
                  <span>NEXORA MOBILE</span>
                </div>

                {/* EXACT 3x2 grid: Row 1 [آگهی‌ها, مخاطبین, اعلان‌ها] / Row 2 [EMPTY, بازار ارز دیجیتال, همراه بانک] */}
                <div className="nxm-home-grid">
                  {renderAppTile(bySlot(1, 1))}
                  {renderAppTile(bySlot(1, 2))}
                  {renderAppTile(bySlot(1, 3))}
                  <div className="nxm-app-slot-empty" aria-hidden="true" />
                  {renderAppTile(bySlot(2, 2))}
                  {renderAppTile(bySlot(2, 3))}
                </div>

                {lockNotice && (
                  <div style={{ padding: '0 18px' }}>
                    <div className="nxm-notice is-warn">{lockNotice}</div>
                  </div>
                )}

                <div className="nxm-home-spacer" />
                <div className="nxm-home-dots" aria-hidden="true"><i /></div>
              </>
            ) : !userId ? (
              <>
                <header className="nxm-app-head">
                  <button type="button" className="nxm-back-btn" onClick={() => setActiveApp('home')}>‹ {fa ? 'خانه' : 'Home'}</button>
                  <h2>NEXORA MOBILE</h2>
                  <span className="nxm-app-head-icon">🔒</span>
                </header>
                <div className="nxm-app-body">
                  <div className="nxm-empty">{fa ? 'برای استفاده از برنامه‌های موبایل، ابتدا وارد حساب کاربری شوید.' : 'Sign in to use Nexora Mobile apps.'}</div>
                </div>
              </>
            ) : activeApp === 'contacts' ? (
              <ContactsApp
                userId={userId}
                fa={fa}
                initialPeer={dmPeer}
                onBackHome={() => { setDmPeer(null); setActiveApp('home'); }}
                onOpenProfile={onOpenProfile}
              />
            ) : activeApp === 'notifications' ? (
              <NotificationsApp
                userId={userId}
                fa={fa}
                onBackHome={() => setActiveApp('home')}
                onUnreadChange={onUnreadChange}
                onRefreshGame={onRefreshGame}
              />
            ) : activeApp === 'bank' && lvl >= 4 ? (
              <BankApp
                fa={fa}
                onBackHome={() => setActiveApp('home')}
                onRefreshGame={onRefreshGame}
              />
            ) : activeApp === 'market' && lvl >= 3 ? (
              <MarketApp
                fa={fa}
                ownedProperties={ownedProperties}
                ownedVehicles={ownedVehicles}
                onBackHome={() => setActiveApp('home')}
                onOpenProfile={onOpenProfile}
                onMessageSeller={(peer) => { setDmPeer(peer); setActiveApp('contacts'); }}
                onRefreshGame={onRefreshGame}
              />
            ) : activeApp === 'crypto' && lvl >= 5 ? (
              <CryptoApp
                fa={fa}
                onBackHome={() => setActiveApp('home')}
                onRefreshGame={onRefreshGame}
              />
            ) : null}

            {/* Home indicator bar (NO dock!) */}
            <div className="nxm-home-indicator-wrap">
              <button
                type="button"
                className="nxm-home-indicator"
                onClick={() => { if (activeApp === 'home') onClose?.(); else { setDmPeer(null); setActiveApp('home'); } }}
                aria-label={activeApp === 'home' ? (fa ? 'بستن موبایل' : 'Close phone') : (fa ? 'بازگشت به صفحه اصلی' : 'Home')}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="nxm-close-outside"
          onClick={onClose}
          aria-label={fa ? 'بستن موبایل' : 'Close phone'}
          title={fa ? 'بستن موبایل' : 'Close'}
        >
          ×
        </button>
      </div>
    </div>
  );
}
