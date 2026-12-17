import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import LandscapePreview from './LandscapePreview.jsx';
import './styles.css';

const hasSupabaseConfig = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);
// Map-only mode is opt-in. Production must render the full game shell; local development
// can still use the lightweight landscape when no Supabase environment is configured.
const useLandscapePreview = import.meta.env.VITE_LANDSCAPE_PREVIEW === 'true' || (import.meta.env.DEV && !hasSupabaseConfig);
const AppEntry = useLandscapePreview ? LandscapePreview : App;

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

createRoot(document.getElementById('root')).render(
  <React.StrictMode><AppErrorBoundary><AppEntry /></AppErrorBoundary></React.StrictMode>
);
