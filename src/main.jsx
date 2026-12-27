import React from 'react';
import { createRoot } from 'react-dom/client';
import LandscapePreview from './LandscapePreview.jsx';
import './styles.css';
import './hud-compact-overrides.css';
import './mobile-first-landscape.css';


class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('Nexora City render crash:', error, info?.componentStack);
  }
  render() {
    if (this.state.error) {
      return <main style={{minHeight:'100vh',background:'#10110f',color:'#eee9df',padding:'32px',fontFamily:'Arial,sans-serif'}}>
        <h1 style={{color:'#d4b474'}}>NEXORA CITY</h1>
        <h2>خطا در بارگذاری بازی</h2>
        <p>بازی وارد شده اما یکی از بخش‌های رابط کاربری با خطا متوقف شده است.</p>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#24241e',padding:'16px',border:'1px solid #806b48',borderRadius:'8px',fontSize:'12px'}}>{String(this.state.error?.message || this.state.error)}</pre>
        <button onClick={()=>window.location.reload()} style={{padding:'12px 18px',background:'#b7965e',border:0,fontWeight:700}}>تلاش دوباره</button>
      </main>;
    }
    return this.props.children;
  }
}

// Request browser fullscreen on the first meaningful mobile interaction.
// Installed PWAs use the manifest fullscreen mode; native APKs use Android immersive mode.
function enableBrowserFullscreenOnFirstGesture() {
  if (window.Capacitor?.isNativePlatform?.()) return;
  const standalone = window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
  if (standalone) return;
  const root = document.documentElement;
  if (typeof root.requestFullscreen !== 'function') return;
  const onFirstGesture = (event) => {
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (document.fullscreenElement) { window.removeEventListener('pointerdown', onFirstGesture, true); return; }
    try {
      const result = root.requestFullscreen({ navigationUI: 'hide' });
      Promise.resolve(result).then(
        () => window.removeEventListener('pointerdown', onFirstGesture, true),
        () => { /* Keep listening to retry after a denied request. */ }
      );
    } catch {
      try { Promise.resolve(root.requestFullscreen()).then(() => window.removeEventListener('pointerdown', onFirstGesture, true), () => {}); }
      catch { /* Fullscreen is optional; the game remains usable. */ }
    }
  };
  window.addEventListener('pointerdown', onFirstGesture, true);
}
enableBrowserFullscreenOnFirstGesture();

createRoot(document.getElementById('root')).render(
  <React.StrictMode><AppErrorBoundary><LandscapePreview /></AppErrorBoundary></React.StrictMode>
);
