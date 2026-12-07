import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
import AuthGate from './AuthGate';

const initialBuildings = [
  { id: 1, name: 'Family Estate', type: 'HQ', level: 1, x: 50, y: 48, icon: '♜' },
  { id: 2, name: 'Nightclub', type: 'Business', level: 1, x: 25, y: 30, icon: '♫' },
  { id: 3, name: 'Garage', type: 'Operations', level: 1, x: 73, y: 29, icon: '⚒' },
  { id: 4, name: 'Safehouse', type: 'Security', level: 1, x: 28, y: 70, icon: '◆' },
  { id: 5, name: 'Warehouse', type: 'Storage', level: 1, x: 73, y: 69, icon: '▦' },
];

function CityMap({ buildings, selected, onSelect, plots, selectedPlot, onSelectPlot }) {
  const host = useRef(null);
  const game = useRef(null);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const drag = useRef(null);
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  function pointerDown(e) {
    if (e.target.closest('button')) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(pts[0].x-pts[1].x, pts[0].y-pts[1].y), zoom: view.zoom };
      drag.current = null;
    } else {
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: view.x, oy: view.y, moved: false };
    }
  }
  function pointerMove(e) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const pts = [...pointers.current.values()];
      const distance = Math.hypot(pts[0].x-pts[1].x, pts[0].y-pts[1].y);
      setView(v => ({ ...v, zoom: clamp(pinch.current.zoom * distance / pinch.current.distance, 1, 2.4) }));
    } else if (drag.current?.id === e.pointerId) {
      const dx = e.clientX-drag.current.x, dy = e.clientY-drag.current.y;
      if (Math.abs(dx)+Math.abs(dy)>5) drag.current.moved = true;
      if (drag.current.moved) setView(v => ({ ...v, x: clamp(drag.current.ox+dx, -260, 260), y: clamp(drag.current.oy+dy, -180, 180) }));
    }
  }
  function pointerUp(e) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (drag.current?.id === e.pointerId) drag.current = null;
  }
  function zoomBy(amount) { setView(v => ({ ...v, zoom: clamp(v.zoom+amount, 1, 2.4) })); }

  useEffect(() => {
    let cancelled = false;
    let instance = null;
    import('phaser').then(({ default: Phaser }) => {
      if (cancelled || !host.current) return;
      class CityScene extends Phaser.Scene {
        constructor() { super('city'); }
        create() {
          const g = this.add.graphics();
          g.fillStyle(0x171b19, 1); g.fillRect(0, 0, 1000, 620);
          const diamond = (x, y, w, h, color, alpha = 1) => {
            g.fillStyle(color, alpha); g.beginPath();
            g.moveTo(x, y-h/2); g.lineTo(x+w/2, y); g.lineTo(x, y+h/2); g.lineTo(x-w/2, y); g.closePath(); g.fillPath();
          };
          const iso = (i, j) => ({ x: 500 + (i-j)*48, y: 58 + (i+j)*25 });
          // Isometric city floor: every tile has its own curb and surface.
          for (let j=0;j<11;j++) for (let i=0;i<13;i++) {
            const p=iso(i,j), road=(i===5 || j===5), curb=(i===4 || i===6 || j===4 || j===6);
            diamond(p.x,p.y+5,98,51,0x080a08,.35);
            diamond(p.x,p.y,96,49,road?0x34362f:curb?0x45453a:((i+j)%2?0x343a30:0x30372e));
            if (road) {
              g.lineStyle(1,0x777565,.36);
              g.beginPath();g.moveTo(p.x,p.y-22);g.lineTo(p.x+45,p.y);g.lineTo(p.x,p.y+22);g.lineTo(p.x-45,p.y);g.strokePath();
              if (i===5 && j!==5) { g.lineStyle(2,0xb7a878,.55);g.beginPath();g.moveTo(p.x-2,p.y-16);g.lineTo(p.x+2,p.y+16);g.strokePath(); }
            } else {
              diamond(p.x,p.y,88,43,(i+j)%3===0?0x3c4436:0x394135,.7);
            }
          }
          // Sidewalk markings and small street details.
          for (let j=0;j<10;j++) {
            const p=iso(5,j);
            if (j!==4 && j!==5) {
              g.fillStyle(0xc0ad7a,.5);g.fillCircle(p.x+18,p.y-3,2);
              g.fillStyle(0x171b17,1);g.fillCircle(p.x+18,p.y-3,1);
            }
          }
          const building=(x,y,w,h,top,front,side,lit=false)=>{
            // cast shadow, front and right walls, roof, trim and windows
            diamond(x+10,y+13,w+28,28,0x090b08,.55);
            g.fillStyle(side,1);g.beginPath();g.moveTo(x+w/2,y-h/2);g.lineTo(x+w/2,y+h/2);g.lineTo(x+w/2,y+h/2+42);g.lineTo(x+w/2,y-h/2+42);g.closePath();g.fillPath();
            g.fillStyle(front,1);g.beginPath();g.moveTo(x-w/2,y-h/2);g.lineTo(x+w/2,y-h/2);g.lineTo(x+w/2,y-h/2+42);g.lineTo(x-w/2,y-h/2+42);g.closePath();g.fillPath();
            g.fillStyle(top,1);g.beginPath();g.moveTo(x,y-h/2-25);g.lineTo(x+w/2,y-h/2);g.lineTo(x,y+h/2-25);g.lineTo(x-w/2,y-h/2);g.closePath();g.fillPath();
            g.lineStyle(2,0xc0a36d,.75);g.beginPath();g.moveTo(x,y-h/2-25);g.lineTo(x+w/2,y-h/2);g.lineTo(x,y+h/2-25);g.lineTo(x-w/2,y-h/2);g.closePath();g.strokePath();
            for(let k=0;k<3;k++){
              const wx=x-w/2+13+k*18;
              g.fillStyle(lit?0xe0bd72:0x9b9b7a,.85);g.fillRect(wx,y-h/2+11,8,12);
              g.lineStyle(1,0x282820,1);g.strokeRect(wx,y-h/2+11,8,12);
            }
            g.fillStyle(0x171914,1);g.fillRect(x-5,y+5,11,15);
          };
          // Five signature properties aligned with the selectable property markers.
          building(250,177,76,48,0x806b4a,0x554633,0x393126,true);
          building(730,170,82,52,0x5d5547,0x454039,0x302d28);
          building(500,294,112,66,0x756747,0x574b34,0x383124,true);
          building(280,421,74,47,0x555d50,0x3f493b,0x2d352b);
          building(730,414,92,58,0x6a6048,0x4c4434,0x302b22);
          // Trees, planters and street lamps.
          const tree=(x,y)=>{g.fillStyle(0x211d16,1);g.fillRect(x-2,y,4,13);g.fillStyle(0x283e2c,1);g.fillCircle(x,y-5,10);g.fillStyle(0x496044,.8);g.fillCircle(x-4,y-9,5);};
          [[130,270],[390,130],[850,280],[410,480],[850,500],[140,500],[610,115]].forEach(p=>tree(p[0],p[1]));
          const lamp=(x,y)=>{g.lineStyle(2,0x9a8b68,1);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-27);g.lineTo(x+8,y-31);g.strokePath();g.fillStyle(0xe4c783,.9);g.fillCircle(x+8,y-31,3);};
          [[420,215],[615,390],[190,370],[820,330]].forEach(p=>lamp(p[0],p[1]));
          // Parked cars on the avenue, rendered as tiny isometric silhouettes.
          const car=(x,y,color)=>{diamond(x,y,34,17,0x11120f,.9);diamond(x,y-4,30,14,color);g.fillStyle(0x9ca39a,.8);g.fillRect(x-7,y-10,13,5);};
          car(430,265,0x6c3028);car(570,345,0x77766b);car(455,420,0x293d48);car(610,218,0x8b744b);
          this.add.text(24,18,'DISTRICT 01  /  LITTLE ITALY',{fontFamily:'Arial',fontSize:'16px',color:'#c0a777',letterSpacing:3});
          this.add.text(24,590,'YOUR TERRITORY  •  NEW YORK',{fontFamily:'Arial',fontSize:'11px',color:'#858575',letterSpacing:3});
          this.add.text(840,590,'MF  /  1928',{fontFamily:'Arial',fontSize:'10px',color:'#8b7959',letterSpacing:2});
        }
      }
      instance = new Phaser.Game({
        type: Phaser.CANVAS, width:1000, height:620, parent:host.current,
        backgroundColor:'#171b19', scene:CityScene,
        scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
        render:{antialias:true}
      });
      game.current = instance;
    }).catch(err => console.error('Unable to load city renderer',err));
    return () => { cancelled=true; instance?.destroy(true); game.current=null; };
  }, []);

  return <div className="map-shell" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
    <div className="map-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
      <div className="phaser-host" ref={host} />
      <div className="map-buildings">
        {plots.filter(p => !p.built).map(p => <button key={p.id} className={`land-plot ${p.owned ? 'owned' : ''} ${selectedPlot === p.id ? 'chosen' : ''}`} style={{ left: p.x + '%', top: p.y + '%' }} onClick={() => onSelectPlot(p.id)}><span>{p.owned ? '⌂' : '+'}</span><small>{p.owned ? 'OWNED LAND' : 'FOR SALE'}</small></button>)}
        {buildings.map(b => <button key={b.id} className={`building ${selected === b.id ? 'chosen' : ''}`} style={{ left: b.x + '%', top: b.y + '%' }} onClick={() => onSelect(b.id)}>
          <span className="building-icon">{b.icon}</span><span className="building-label">{b.name}</span><small>LVL {b.level}</small>
        </button>)}
      </div>
    </div>
    <div className="map-compass">N ↑</div>
    <div className="map-controls"><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(.2)} aria-label="Zoom in">+</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(-.2)} aria-label="Zoom out">−</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => setView({x:0,y:0,zoom:1})} aria-label="Reset map">⌖</button></div>
    <div className="map-hint">DRAG TO EXPLORE · PINCH TO ZOOM</div>
  </div>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [saveReady, setSaveReady] = useState(false);
  const [tab, setTab] = useState('city');
  const [selected, setSelected] = useState(1);
  const [cash, setCash] = useState(12500);
  const [respect, setRespect] = useState(120);
  const [buildings, setBuildings] = useState(initialBuildings);
  const [landPlots, setLandPlots] = useState([{id:1,x:15,y:43,owned:false,built:false},{id:2,x:85,y:43,owned:false,built:false},{id:3,x:42,y:78,owned:false,built:false},{id:4,x:58,y:78,owned:false,built:false},{id:5,x:15,y:78,owned:false,built:false}]);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [notice, setNotice] = useState('Welcome home, Don. Your empire starts here.');

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.error('Session check failed:', error.message);
      setSession(data?.session ?? null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      if (!nextSession) {
        setProfile(null);
        setSaveReady(false);
      }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPlayer() {
      if (!session?.user) { setSaveReady(false); return; }
      setAuthLoading(true);
      const user = session.user;
      let { data: playerProfile, error: profileError } = await supabase
        .from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (profileError) console.error('Profile load failed:', profileError.message);
      if (!playerProfile) {
        const suggested = (user.user_metadata?.username || user.email?.split('@')[0] || 'Player')
          .replace(/[^A-Za-z0-9_]/g, '').slice(0, 24) || 'Player';
        const { data: created, error: createError } = await supabase.from('profiles')
          .insert({ id: user.id, username: suggested, family_name: user.user_metadata?.family_name || 'New Family' })
          .select().single();
        if (createError) console.error('Profile creation failed:', createError.message);
        playerProfile = created;
      }
      const { data: saved, error: saveError } = await supabase
        .from('game_saves').select('save_data').eq('user_id', user.id).maybeSingle();
      if (saveError) console.error('Save load failed:', saveError.message);
      if (cancelled) return;
      setProfile(playerProfile ?? { username: user.email?.split('@')[0] || 'PLAYER', family_name: 'New Family' });
      if (saved?.save_data) {
        const data = saved.save_data;
        if (Number.isFinite(data.cash)) setCash(data.cash);
        if (Number.isFinite(data.respect)) setRespect(data.respect);
        if (Array.isArray(data.buildings)) setBuildings(data.buildings);
        if (Array.isArray(data.landPlots)) setLandPlots(data.landPlots);
        if (typeof data.tab === 'string') setTab(data.tab);
      }
      setSaveReady(true);
      setAuthLoading(false);
    }
    loadPlayer();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id || !saveReady) return;
    const timer = setTimeout(async () => {
      const save_data = { cash, respect, buildings, landPlots, tab };
      const { error } = await supabase.from('game_saves').upsert({
        user_id: session.user.id, save_data, updated_at: new Date().toISOString()
      });
      if (error) console.error('Game save failed:', error.message);
    }, 700);
    return () => clearTimeout(timer);
  }, [session?.user?.id, saveReady, cash, respect, buildings, landPlots, tab]);
  const active = buildings.find(b => b.id === selected);
  const plot = landPlots.find(p => p.id === selectedPlot);
  const cost = active ? active.level * 2500 : 2500;
  const landCost = 3000;
  const buildingOptions = [{name:'Nightclub',type:'Business',icon:'♫',cost:4500},{name:'Garage',type:'Operations',icon:'⚒',cost:4000},{name:'Safehouse',type:'Security',icon:'◆',cost:3500},{name:'Warehouse',type:'Storage',icon:'▦',cost:5000}];
  function buyLand() {
    if (!plot || cash < landCost) { setNotice('Not enough cash to buy this land.'); return; }
    setCash(v => v - landCost);
    setLandPlots(list => list.map(p => p.id === plot.id ? {...p, owned:true} : p));
    setNotice('Land acquired. Choose a property to build.');
  }
  function construct(option) {
    if (!plot?.owned || cash < option.cost) { setNotice('Not enough cash to construct this property.'); return; }
    const id = Math.max(0,...buildings.map(b=>b.id))+1;
    setCash(v => v - option.cost);
    setBuildings(list => [...list,{id,name:option.name,type:option.type,level:1,x:plot.x,y:plot.y,icon:option.icon}]);
    setLandPlots(list => list.map(p => p.id === plot.id ? {...p,built:true} : p));
    setSelected(id); setSelectedPlot(null);
    setNotice(`${option.name} is now under your control.`);
  }

  function upgrade() {
    if (cash < cost) { setNotice('Not enough cash for this upgrade. Complete a job first.'); return; }
    setCash(v => v - cost);
    setBuildings(list => list.map(b => b.id === selected ? { ...b, level: b.level + 1 } : b));
    setNotice(`${active.name} upgraded. The family grows stronger.`);
    setRespect(v => v + 10);
  }
  function job() {
    setCash(v => v + 1800); setRespect(v => v + 5);
    setNotice('Job completed. +$1,800 cash and +5 respect.');
  }

  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">MF</div><h1>MAFIA FATHERS</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">MF</div><div><strong>MAFIA FATHERS</strong><span>RULE THE UNDERWORLD</span></div></div>
      <div className="player"><span className="online-dot" /> DON <b>{profile?.username?.toUpperCase() || 'PLAYER'}</b><div className="avatar">D</div></div>
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}
    <section className="stats hud-stats">
      <div className="stat"><span>CASH</span><strong>$ {cash.toLocaleString('en-US')}</strong><small>↗ Family funds</small></div>
      <div className="stat"><span>RESPECT</span><strong>{respect.toLocaleString('en-US')}</strong><small>◆ Street reputation</small></div>
      <div className="stat"><span>FAMILY RANK</span><strong># 128</strong><small>↑ Top 15% this season</small></div>
      <div className="stat"><span>POWER</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</strong><small>♜ Territory strength</small></div>
    </section>
    <nav className="tabs game-nav">{[['city','⌂','CITY'],['family','♟','FAMILY'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">CONTROLLED</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={id=>{setSelected(id);setSelectedPlot(null)}} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={id=>{setSelected(null);setSelectedPlot(id)}} />
        <div className="map-legend"><span><i className="legend-gold"/> YOUR BUILDINGS</span><span><i className="legend-road"/> CITY STREETS</span></div>
      </div>
      <aside className="side-panel property-sheet"><div className="sheet-grip"/>{plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div>{!plot.owned ? <><p className="land-description">Claim this city block and expand your family territory.</p><div className="detail-row"><span>Purchase price</span><b>$ {landCost.toLocaleString('en-US')}</b></div><button className="gold-button" onClick={buyLand}>BUY THIS LAND <span>↗</span></button></> : <><p className="land-description">Choose what your family will build here.</p><div className="build-options">{buildingOptions.map(option=><button key={option.name} className="build-option" onClick={()=>construct(option)}><span className="option-icon">{option.icon}</span><span><b>{option.name}</b><small>$ {option.cost.toLocaleString('en-US')}</small></span><i>＋</i></button>)}</div></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <div className="notice">{notice}</div>
      </> : <><div className="property-title"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Select a property</h2><p className="muted">Tap a building or vacant plot on the map.</p></div></div></>}</aside>
    </section>}
    {tab === 'family' && <section className="simple-panel"><p className="eyebrow">THE INNER CIRCLE</p><h2>Your Family</h2><p className="muted">Your crew is waiting for orders. Recruitment and crew roles are coming in the next build.</p><div className="feature-card"><span>♟</span><div><b>Underboss</b><small>Position available</small></div><label>LOCKED</label></div><div className="feature-card"><span>◆</span><div><b>Enforcers</b><small>Recruit your first crew</small></div><label>LOCKED</label></div></section>}
    {tab === 'jobs' && <section className="simple-panel"><p className="eyebrow">MAKE YOUR MOVE</p><h2>Available Jobs</h2><p className="muted">Take on jobs to earn cash and respect for your family.</p><div className="job-card"><div><span className="job-type">QUICK JOB · LOW RISK</span><h3>Collect Protection Money</h3><p className="muted">A local shopkeeper needs a reminder about the family arrangement.</p><b>Reward: $1,800 + 5 Respect</b></div><button className="gold-button" onClick={job}>START JOB ↗</button></div></section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Family Rankings</h2><div className="rank-row"><b>01</b><span>THE BLACK HAND</span><strong>9,840 PWR</strong></div><div className="rank-row"><b>02</b><span>RED CROWN</span><strong>8,210 PWR</strong></div><div className="rank-row you"><b>128</b><span>YOUR FAMILY · KHODERAD</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')} PWR</strong></div></section>}
    {tab !== 'city' && <footer><span>MF © 2026 MAFIA FATHERS</span><span>BUILD YOUR LEGACY. RULE THE UNDERWORLD.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}