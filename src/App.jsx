import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';

const initialBuildings = [
  { id: 1, name: 'Family Estate', type: 'HQ', level: 1, x: 50, y: 48, icon: '♜' },
  { id: 2, name: 'Nightclub', type: 'Business', level: 1, x: 25, y: 30, icon: '♫' },
  { id: 3, name: 'Garage', type: 'Operations', level: 1, x: 73, y: 29, icon: '⚒' },
  { id: 4, name: 'Safehouse', type: 'Security', level: 1, x: 28, y: 70, icon: '◆' },
  { id: 5, name: 'Warehouse', type: 'Storage', level: 1, x: 73, y: 69, icon: '▦' },
];

function CityMap({ buildings, selected, onSelect }) {
  const host = useRef(null);
  const game = useRef(null);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const drag = useRef(null);
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  function pointerDown(e) {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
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
    if (!host.current || game.current) return;
    class CityScene extends Phaser.Scene {
      constructor() { super('city'); }
      create() {
        const g = this.add.graphics();
        g.fillStyle(0x171b19, 1); g.fillRect(0, 0, 1000, 620);
        // city blocks and streets
        g.lineStyle(34, 0x292c28, 1);
        g.beginPath(); g.moveTo(0, 170); g.lineTo(1000, 170); g.moveTo(0, 440); g.lineTo(1000, 440);
        g.moveTo(210, 0); g.lineTo(210, 620); g.moveTo(500, 0); g.lineTo(500, 620); g.moveTo(790, 0); g.lineTo(790, 620); g.strokePath();
        g.lineStyle(2, 0x56574c, .5);
        for (let x = 0; x < 1000; x += 50) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 620); g.strokePath(); }
        for (let y = 0; y < 620; y += 50) { g.beginPath(); g.moveTo(0, y); g.lineTo(1000, y); g.strokePath(); }
        this.add.text(28, 24, 'DISTRICT 01  /  LITTLE ITALY', { fontFamily: 'Arial', fontSize: '17px', color: '#b5a27c', letterSpacing: 3 });
        this.add.text(28, 580, 'YOUR TERRITORY', { fontFamily: 'Arial', fontSize: '12px', color: '#74766c', letterSpacing: 4 });
      }
    }
    game.current = new Phaser.Game({
      type: Phaser.CANVAS, width: 1000, height: 620, parent: host.current,
      backgroundColor: '#171b19', scene: CityScene,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      render: { antialias: true }
    });
    return () => { game.current?.destroy(true); game.current = null; };
  }, []);

  return <div className="map-shell" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
    <div className="map-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
      <div className="phaser-host" ref={host} />
      <div className="map-buildings">
        {buildings.map(b => <button key={b.id} className={`building ${selected === b.id ? 'chosen' : ''}`} style={{ left: b.x + '%', top: b.y + '%' }} onClick={() => onSelect(b.id)}>
          <span className="building-icon">{b.icon}</span><span className="building-label">{b.name}</span><small>LVL {b.level}</small>
        </button>)}
      </div>
    </div>
    <div className="map-compass">N ↑</div>
    <div className="map-controls"><button type="button" onClick={() => zoomBy(.2)} aria-label="Zoom in">+</button><button type="button" onClick={() => zoomBy(-.2)} aria-label="Zoom out">−</button><button type="button" onClick={() => setView({x:0,y:0,zoom:1})} aria-label="Reset map">⌖</button></div>
    <div className="map-hint">DRAG TO EXPLORE · PINCH TO ZOOM</div>
  </div>;
}

export default function App() {
  const [tab, setTab] = useState('city');
  const [selected, setSelected] = useState(1);
  const [cash, setCash] = useState(12500);
  const [respect, setRespect] = useState(120);
  const [buildings, setBuildings] = useState(initialBuildings);
  const [notice, setNotice] = useState('Welcome home, Don. Your empire starts here.');
  const active = buildings.find(b => b.id === selected);
  const cost = active ? active.level * 2500 : 2500;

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

  return <main className="app">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">MF</div><div><strong>MAFIA FATHERS</strong><span>RULE THE UNDERWORLD</span></div></div>
      <div className="player"><span className="online-dot" /> DON <b>KHODERAD</b><div className="avatar">D</div></div>
    </header>
    <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>
    <section className="stats">
      <div className="stat"><span>CASH</span><strong>$ {cash.toLocaleString('en-US')}</strong><small>↗ Family funds</small></div>
      <div className="stat"><span>RESPECT</span><strong>{respect.toLocaleString('en-US')}</strong><small>◆ Street reputation</small></div>
      <div className="stat"><span>FAMILY RANK</span><strong># 128</strong><small>↑ Top 15% this season</small></div>
      <div className="stat"><span>POWER</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</strong><small>♜ Territory strength</small></div>
    </section>
    <nav className="tabs">{[['city','⌂','CITY'],['family','♟','FAMILY'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid">
      <div className="city-panel"><div className="panel-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">CONTROLLED</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={setSelected} />
        <div className="map-legend"><span><i className="legend-gold"/> YOUR BUILDINGS</span><span><i className="legend-road"/> CITY STREETS</span><span>CLICK A BUILDING TO MANAGE</span></div>
      </div>
      <aside className="side-panel"><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active?.name}</h2><p className="muted">{active?.type} · Little Italy</p>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <div className="notice">{notice}</div>
        <div className="side-divider"/><p className="eyebrow">FAMILY BUSINESS</p><p className="muted">Keep your businesses growing to increase your influence across the city.</p>
      </aside>
    </section>}
    {tab === 'family' && <section className="simple-panel"><p className="eyebrow">THE INNER CIRCLE</p><h2>Your Family</h2><p className="muted">Your crew is waiting for orders. Recruitment and crew roles are coming in the next build.</p><div className="feature-card"><span>♟</span><div><b>Underboss</b><small>Position available</small></div><label>LOCKED</label></div><div className="feature-card"><span>◆</span><div><b>Enforcers</b><small>Recruit your first crew</small></div><label>LOCKED</label></div></section>}
    {tab === 'jobs' && <section className="simple-panel"><p className="eyebrow">MAKE YOUR MOVE</p><h2>Available Jobs</h2><p className="muted">Take on jobs to earn cash and respect for your family.</p><div className="job-card"><div><span className="job-type">QUICK JOB · LOW RISK</span><h3>Collect Protection Money</h3><p className="muted">A local shopkeeper needs a reminder about the family arrangement.</p><b>Reward: $1,800 + 5 Respect</b></div><button className="gold-button" onClick={job}>START JOB ↗</button></div></section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Family Rankings</h2><div className="rank-row"><b>01</b><span>THE BLACK HAND</span><strong>9,840 PWR</strong></div><div className="rank-row"><b>02</b><span>RED CROWN</span><strong>8,210 PWR</strong></div><div className="rank-row you"><b>128</b><span>YOUR FAMILY · KHODERAD</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')} PWR</strong></div></section>}
    <footer><span>MF © 2026 MAFIA FATHERS</span><span>BUILD YOUR LEGACY. RULE THE UNDERWORLD.</span><span>EARLY DEVELOPMENT BUILD</span></footer>
  </main>;
}