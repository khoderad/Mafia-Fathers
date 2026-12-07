import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
import AuthGate, { ResetPassword } from './AuthGate';

const initialBuildings = [
  { id: 1, name: 'Street Hideout', type: 'HQ', level: 1, x: 50, y: 48, icon: '⌂' },
];

function CityMap({ buildings, selected, onSelect, plots, selectedPlot, onSelectPlot }) {
  const host = useRef(null);
  const viewport = useRef(null);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 0.62 });
  const drag = useRef(null);
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const worldWidth = 2400;
  const worldHeight = 1500;

  function limits(zoom) {
    const rect = viewport.current?.getBoundingClientRect();
    return {
      x: Math.max(0, (worldWidth * zoom - (rect?.width || 390)) / 2),
      y: Math.max(0, (worldHeight * zoom - (rect?.height || 700)) / 2)
    };
  }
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
      setView(v => {
        const zoom = clamp(pinch.current.zoom * distance / pinch.current.distance, 0.48, 1.35);
        const max = limits(zoom);
        return { zoom, x: clamp(v.x, -max.x, max.x), y: clamp(v.y, -max.y, max.y) };
      });
    } else if (drag.current?.id === e.pointerId) {
      const dx = e.clientX-drag.current.x, dy = e.clientY-drag.current.y;
      if (Math.abs(dx)+Math.abs(dy)>4) drag.current.moved = true;
      if (drag.current.moved) setView(v => {
        const max = limits(v.zoom);
        return { ...v, x: clamp(drag.current.ox+dx, -max.x, max.x), y: clamp(drag.current.oy+dy, -max.y, max.y) };
      });
    }
  }
  function pointerUp(e) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (drag.current?.id === e.pointerId) drag.current = null;
  }
  function zoomBy(amount) {
    setView(v => {
      const zoom = clamp(v.zoom + amount, 0.48, 1.35);
      const max = limits(zoom);
      return { zoom, x: clamp(v.x, -max.x, max.x), y: clamp(v.y, -max.y, max.y) };
    });
  }

  useEffect(() => {
    let cancelled = false;
    let instance = null;
    import('phaser').then(({ default: Phaser }) => {
      if (cancelled || !host.current) return;
      class CityScene extends Phaser.Scene {
        constructor() { super('city'); }
        create() {
          const g = this.add.graphics();
          g.fillStyle(0x171b19, 1); g.fillRect(0, 0, worldWidth, worldHeight);
          const diamond = (x, y, w, h, color, alpha = 1) => {
            g.fillStyle(color, alpha); g.beginPath();
            g.moveTo(x, y-h/2); g.lineTo(x+w/2, y); g.lineTo(x, y+h/2); g.lineTo(x-w/2, y); g.closePath(); g.fillPath();
          };
          const iso = (i, j) => ({ x: 1200 + (i-j)*45, y: 95 + (i+j)*24 });
          // A much larger isometric city grid with avenues, sidewalks and block surfaces.
          for (let j=0;j<27;j++) for (let i=0;i<31;i++) {
            const p=iso(i,j);
            const avenue = i===7 || i===15 || i===23 || j===6 || j===14 || j===22;
            const sidewalk = !avenue && (i===6 || i===8 || i===14 || i===16 || i===22 || i===24 || j===5 || j===7 || j===13 || j===15 || j===21 || j===23);
            const shade = (i*3+j*5)%4;
            diamond(p.x,p.y+5,94,49,0x080a08,.32);
            diamond(p.x,p.y,92,47,avenue?0x383a34:sidewalk?0x48483d:[0x30382f,0x354033,0x394135,0x333b31][shade]);
            if (avenue) {
              g.lineStyle(1,0x85816e,.28);
              g.beginPath();g.moveTo(p.x,p.y-21);g.lineTo(p.x+43,p.y);g.lineTo(p.x,p.y+21);g.lineTo(p.x-43,p.y);g.strokePath();
              if ((i===7 || i===15 || i===23) && j%2===0) {
                g.lineStyle(2,0xc0ad7a,.52);g.beginPath();g.moveTo(p.x-1,p.y-16);g.lineTo(p.x+1,p.y+16);g.strokePath();
              }
            } else {
              diamond(p.x,p.y,82,40,shade%2?0x3c4538:0x394236,.68);
            }
          }
          // Harbor canal and embankment along the eastern edge.
          g.fillStyle(0x182b31,1);g.fillRect(2160,0,240,1500);
          g.fillStyle(0x34505a,.9);g.fillRect(2160,0,10,1500);
          g.fillStyle(0x6d6956,1);g.fillRect(2170,0,18,1500);
          for(let y=35;y<1500;y+=92){
            g.lineStyle(2,0x71909a,.28);g.beginPath();g.moveTo(2200,y);g.lineTo(2380,y+26);g.strokePath();
          }
          // A green public square with paths, benches and trees.
          g.fillStyle(0x263c2b,1);g.fillRoundedRect(130,105,360,245,18);
          g.lineStyle(5,0x9b916d,.45);g.strokeRoundedRect(145,120,330,215,14);
          g.lineStyle(3,0x9a9b70,.6);g.beginPath();g.moveTo(310,125);g.lineTo(310,330);g.moveTo(150,225);g.lineTo(470,225);g.strokePath();
          const tree=(x,y,s=1)=>{g.fillStyle(0x211d16,1);g.fillRect(x-3*s,y,6*s,16*s);g.fillStyle(0x203727,1);g.fillCircle(x,y-8*s,17*s);g.fillStyle(0x496044,.85);g.fillCircle(x-6*s,y-14*s,8*s);};
          for(let y=145;y<320;y+=42) for(let x=165;x<465;x+=48) tree(x,y,.72);
          // Detailed building silhouettes with layered roofs, facades and lit windows.
          const building=(x,y,w,h,top,front,side,lit=false,floors=3)=>{
            diamond(x+12,y+27,w+48,42,0x090b08,.62);
            g.fillStyle(side,1);g.beginPath();g.moveTo(x+w/2,y-h/2);g.lineTo(x+w/2,y+h/2);g.lineTo(x+w/2,y+h/2+floors*17);g.lineTo(x+w/2,y-h/2+floors*17);g.closePath();g.fillPath();
            g.fillStyle(front,1);g.beginPath();g.moveTo(x-w/2,y-h/2);g.lineTo(x+w/2,y-h/2);g.lineTo(x+w/2,y-h/2+floors*17);g.lineTo(x-w/2,y-h/2+floors*17);g.closePath();g.fillPath();
            g.fillStyle(top,1);g.beginPath();g.moveTo(x,y-h/2-24);g.lineTo(x+w/2,y-h/2);g.lineTo(x,y+h/2-24);g.lineTo(x-w/2,y-h/2);g.closePath();g.fillPath();
            g.lineStyle(2,0xc0a36d,.7);g.beginPath();g.moveTo(x,y-h/2-24);g.lineTo(x+w/2,y-h/2);g.lineTo(x,y+h/2-24);g.lineTo(x-w/2,y-h/2);g.closePath();g.strokePath();
            for(let row=0;row<floors;row++) for(let k=0;k<Math.max(2,Math.floor(w/25));k++){
              const wx=x-w/2+12+k*22, wy=y-h/2+8+row*17;
              g.fillStyle(lit && (row+k)%2===0?0xe5c77e:0x9b9b7a,.82);g.fillRect(wx,wy,8,9);
              g.lineStyle(1,0x282820,1);g.strokeRect(wx,wy,8,9);
            }
            g.fillStyle(0x171914,1);g.fillRect(x-6,y+5,12,Math.max(10,floors*4));
          };
          // Landmark properties: exact positions align with the interactive map markers.
          building(600,450,104,68,0x806b4a,0x554633,0x393126,true,4);
          building(1752,435,112,72,0x5d5547,0x454039,0x302d28,false,4);
          building(1200,720,154,92,0x756747,0x574b34,0x383124,true,5);
          building(672,1050,98,64,0x555d50,0x3f493b,0x2d352b,false,3);
          building(1752,1035,120,78,0x6a6048,0x4c4434,0x302b22,false,4);
          // Fill the surrounding blocks with apartments, shops and workshops.
          const blocks=[
            [390,320,78,52],[820,300,88,58],[1020,350,84,54],[1450,300,94,62],[1880,350,92,60],
            [360,610,86,56],[820,590,96,62],[1040,560,82,54],[1450,610,100,66],[1880,620,92,60],
            [380,850,90,58],[900,880,96,62],[1120,920,88,58],[1450,860,100,66],[1900,870,94,62],
            [420,1190,86,56],[850,1240,94,60],[1120,1240,84,54],[1480,1230,96,62],[1880,1200,88,58]
          ];
          blocks.forEach((b,n)=>building(b[0],b[1],b[2],b[3],[0x5c5948,0x665b46,0x4c594a,0x665f4b][n%4],[0x454337,0x4b4234,0x384437,0x4c4537][n%4],[0x302f28,0x342e26,0x293329,0x343026][n%4],n%5===0,2+(n%3)));
          // Empty lots with painted boundaries correspond to purchasable land.
          const lot=(x,y)=>{g.lineStyle(3,0xc3a36b,.65);g.beginPath();g.moveTo(x,y-43);g.lineTo(x+76,y);g.lineTo(x,y+43);g.lineTo(x-76,y);g.closePath();g.strokePath();g.lineStyle(1,0xc3a36b,.25);g.beginPath();g.moveTo(x-30,y-15);g.lineTo(x+30,y+15);g.moveTo(x+30,y-15);g.lineTo(x-30,y+15);g.strokePath();};
          [[360,645],[2040,645],[1008,1170],[1392,1170],[360,1170]].forEach(p=>lot(p[0],p[1]));
          // Street lamps and parked cars bring scale and life to the district.
          const lamp=(x,y)=>{g.lineStyle(3,0x9a8b68,1);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-38);g.lineTo(x+10,y-43);g.strokePath();g.fillStyle(0xe4c783,.9);g.fillCircle(x+10,y-43,4);};
          [[540,250],[960,490],[1510,470],[1930,780],[820,970],[1510,1160],[1130,270],[400,760],[1800,1300]].forEach(p=>lamp(p[0],p[1]));
          const car=(x,y,color)=>{diamond(x,y,42,22,0x11120f,.9);diamond(x,y-5,36,17,color);g.fillStyle(0x9ca39a,.8);g.fillRect(x-8,y-12,16,6);};
          car(780,480,0x6c3028);car(1020,770,0x77766b);car(1480,700,0x293d48);car(520,900,0x8b744b);car(1850,980,0x6c3028);car(1320,1120,0x566b74);

          // Slow-moving street traffic adds life without obscuring the isometric city.
          const movingCar=(x,y,color,direction=1,speed=9000)=>{
            const vehicle=this.add.container(x,y);
            const body=this.add.graphics();
            body.fillStyle(0x080907,.55);body.fillEllipse(3,8,48,18);
            body.fillStyle(color,1);body.fillPoints([
              {x:-23,y:0},{x:-11,y:-10},{x:13,y:-10},{x:24,y:0},{x:13,y:10},{x:-12,y:10}
            ],true);
            body.fillStyle(0x9ca99e,.85);body.fillPoints([
              {x:-10,y:-7},{x:9,y:-7},{x:15,y:0},{x:-15,y:0}
            ],true);
            body.fillStyle(0xe4c783,.9);body.fillCircle(20,-3,2);body.fillCircle(20,3,2);
            body.fillStyle(0x8e3028,.9);body.fillCircle(-20,-3,2);body.fillCircle(-20,3,2);
            vehicle.add(body);
            vehicle.setDepth(y);
            this.tweens.add({
              targets:vehicle,x:x+direction*360,y:y+direction*190,
              duration:speed,ease:'Linear',repeat:-1,yoyo:true,
              onUpdate:()=>vehicle.setDepth(vehicle.y)
            });
          };
          movingCar(620,560,0x76513a,1,14500);
          movingCar(1510,560,0x344c55,-1,17000);
          movingCar(920,1010,0x6b302b,1,19000);
          movingCar(1740,850,0x77766b,-1,16000);

          // Pedestrians bring the sidewalks to life; each walker follows an isometric block path.
          const pedestrian=(x,y,coat,skin,pace=11000,dx=-90,dy=48)=>{
            const person=this.add.container(x,y);
            const figure=this.add.graphics();
            figure.fillStyle(0x080907,.48);figure.fillEllipse(1,8,17,8);
            figure.fillStyle(0x171714,1);figure.fillEllipse(-3,4,4,7);figure.fillEllipse(4,4,4,7);
            figure.fillStyle(coat,1);figure.fillRoundedRect(-5,-10,10,14,3);
            figure.fillStyle(0x25231e,1);figure.fillRect(-5,-3,10,3);
            figure.fillStyle(skin,1);figure.fillCircle(0,-14,4);
            figure.fillStyle(0x28251f,1);figure.fillEllipse(0,-17,9,5);
            figure.fillStyle(0xd0b887,.65);figure.fillRect(-2,-8,2,5);
            person.add(figure);person.setDepth(y+10);
            this.tweens.add({targets:person,x:x+dx,y:y+dy,duration:pace,ease:'Sine.easeInOut',repeat:-1,yoyo:true,
              onUpdate:()=>person.setDepth(person.y+10)});
          };
          const walkRoutes=[
            [iso(6,9),0x6b3930,0xb98567,12500,-90,48],
            [iso(8,17),0x465b61,0xc18d70,14800,-90,48],
            [iso(14,9),0x77704e,0xd1a27d,13200,-90,48],
            [iso(16,17),0x514b63,0xa9765d,15500,-90,48],
            [iso(22,9),0x6b5840,0xc99575,14000,-90,48],
            [iso(24,17),0x43594a,0xb98469,16000,-90,48],
            [iso(10,7),0x5d4140,0xc38f70,13800,90,48],
            [iso(19,15),0x5a625f,0xd0a17e,15200,90,48]
          ];
          walkRoutes.forEach(([p,coat,skin,pace,dx,dy])=>pedestrian(p.x,p.y,coat,skin,pace,dx,dy));

          // Warm street lamps gently breathe to create a late-night atmosphere.
          const lampGlow=this.add.graphics();
          lampGlow.fillStyle(0xe4c783,.09);
          [[550,207],[970,447],[1520,427],[1940,737],[830,927],[1520,1117],[1140,227],[410,717],[1810,1257]]
            .forEach(([x,y])=>lampGlow.fillCircle(x,y,24));
          this.tweens.add({targets:lampGlow,alpha:{from:.55,to:1},duration:2200,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
          // District labels and navigation landmarks.
          this.add.text(115,45,'LITTLE ITALY',{fontFamily:'Arial',fontSize:'25px',color:'#c0a777',letterSpacing:5});
          this.add.text(115,78,'DISTRICT 01  /  FAMILY TERRITORY',{fontFamily:'Arial',fontSize:'12px',color:'#858575',letterSpacing:3});
          this.add.text(145,385,'WASHINGTON SQUARE',{fontFamily:'Arial',fontSize:'11px',color:'#a7a17f',letterSpacing:2});
          this.add.text(2200,55,'EAST RIVER',{fontFamily:'Arial',fontSize:'16px',color:'#8da7a4',letterSpacing:4});
          this.add.text(120,1435,'NEW YORK  •  1928',{fontFamily:'Arial',fontSize:'13px',color:'#858575',letterSpacing:4});
          this.add.text(2160,1435,'MF  /  01',{fontFamily:'Arial',fontSize:'12px',color:'#8b7959',letterSpacing:3});
        }
      }
      instance = new Phaser.Game({
        type: Phaser.CANVAS, width:worldWidth, height:worldHeight, parent:host.current,
        backgroundColor:'#171b19', scene:CityScene,
        scale:{mode:Phaser.Scale.NONE},
        render:{antialias:true}
      });
    }).catch(err => console.error('Unable to load city renderer',err));
    return () => { cancelled=true; instance?.destroy(true); };
  }, []);

  return <div ref={viewport} className="map-shell" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
    <div className="map-world" style={{ transform: 'translate(calc(-50% + '+view.x+'px), calc(-50% + '+view.y+'px)) scale('+view.zoom+')' }}>
      <div className="phaser-host" ref={host} />
      <div className="map-buildings">
        {plots.filter(p => !p.built).map(p => <button key={p.id} className={'land-plot '+(p.owned ? 'owned ' : '')+(selectedPlot === p.id ? 'chosen' : '')} style={{ left: p.x + '%', top: p.y + '%' }} onClick={() => onSelectPlot(p.id)}><span>{p.owned ? '⌂' : '+'}</span><small>{p.owned ? 'OWNED LAND' : 'FOR SALE'}</small></button>)}
        {buildings.map(b => <button key={b.id} className={'building '+(selected === b.id ? 'chosen' : '')} style={{ left: b.x + '%', top: b.y + '%' }} onClick={() => onSelect(b.id)}>
          <span className="building-icon">{b.icon}</span><span className="building-label">{b.name}</span><small>LVL {b.level}</small>
        </button>)}
      </div>
    </div>
    <div className="map-compass">N ↑</div>
    <div className="map-controls"><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(.12)} aria-label="Zoom in">+</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(-.12)} aria-label="Zoom out">−</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => setView({x:0,y:0,zoom:.62})} aria-label="Reset map">⌖</button></div>
    <div className="map-hint">DRAG TO EXPLORE · PINCH TO ZOOM</div>
  </div>;
}
export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(() => window.location.hash.includes('type=recovery'));
  const [profile, setProfile] = useState(null);
  const [saveReady, setSaveReady] = useState(false);
  const [tab, setTab] = useState('city');
  const [selected, setSelected] = useState(1);
  const [cash, setCash] = useState(500);
  const [respect, setRespect] = useState(0);
  const [buildings, setBuildings] = useState(initialBuildings);
  const [landPlots, setLandPlots] = useState([{id:1,x:15,y:43,owned:false,built:false},{id:2,x:85,y:43,owned:false,built:false},{id:3,x:42,y:78,owned:false,built:false},{id:4,x:58,y:78,owned:false,built:false},{id:5,x:15,y:78,owned:false,built:false}]);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [notice, setNotice] = useState('Welcome home, Don. Your empire starts here.');
  const [activeJob, setActiveJob] = useState(null);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [jobNow, setJobNow] = useState(Date.now());
  const [incomeCollectedAt, setIncomeCollectedAt] = useState(Date.now());
  const [insideBuilding, setInsideBuilding] = useState(null);
  const [interiorRoom, setInteriorRoom] = useState('main');

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.error('Session check failed:', error.message);
      setSession(data?.session ?? null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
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
        if (data.activeJob && Number.isFinite(data.activeJob.endsAt)) setActiveJob(data.activeJob);
        if (Array.isArray(data.familyMembers)) setFamilyMembers(data.familyMembers);
        if (Number.isFinite(data.incomeCollectedAt)) setIncomeCollectedAt(data.incomeCollectedAt);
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
      const save_data = { cash, respect, buildings, landPlots, tab, activeJob, familyMembers, incomeCollectedAt };
      const { error } = await supabase.from('game_saves').upsert({
        user_id: session.user.id, save_data, updated_at: new Date().toISOString()
      });
      if (error) console.error('Game save failed:', error.message);
    }, 700);
    return () => clearTimeout(timer);
  }, [session?.user?.id, saveReady, cash, respect, buildings, landPlots, tab, activeJob, familyMembers]);

  useEffect(() => {
    if (!activeJob) return;
    const timer = setInterval(() => setJobNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [activeJob]);

  const incomeRateFor = building => {
    const rates = { Business: 120, Operations: 80, Security: 45, Storage: 65, HQ: 0 };
    return (building.marketRate ?? rates[building.type] ?? 50) * (building.level || 1);
  };
  const incomePerHour = buildings.reduce((total, building) => total + incomeRateFor(building), 0);

  useEffect(() => {
    if (!session?.user?.id || !saveReady || incomePerHour <= 0) return;
    const collectIncome = () => {
      const now = Date.now();
      const elapsed = Math.min(Math.max(0, now - incomeCollectedAt), 8 * 60 * 60 * 1000);
      const earned = Math.floor(elapsed * incomePerHour / 3600000);
      if (earned > 0) {
        setCash(value => value + earned);
        setIncomeCollectedAt(now);
        setNotice("Your businesses generated $" + earned.toLocaleString("en-US") + " while you were away.");
      }
    };
    collectIncome();
    const timer = setInterval(collectIncome, 10000);
    return () => clearInterval(timer);
  }, [session?.user?.id, saveReady, incomePerHour, incomeCollectedAt]);

  const active = buildings.find(b => b.id === selected);
  const plot = landPlots.find(p => p.id === selectedPlot);
  const cost = active ? active.level * 2500 : 2500;
  const landCost = 3000;
  const buildingOptions = [{name:'Nightclub',type:'Business',icon:'♫',cost:4500},{name:'Garage',type:'Operations',icon:'⚒',cost:4000},{name:'Safehouse',type:'Security',icon:'◆',cost:3500},{name:'Warehouse',type:'Storage',icon:'▦',cost:5000}];
  const marketOptions = [
    {id:'laundromat',name:'Laundromat',type:'Business',icon:'◉',cost:6500,rate:190,requiredRespect:10,description:'A quiet cash business with steady neighborhood traffic.'},
    {id:'jewelry',name:'Jewelry Workshop',type:'Business',icon:'◇',cost:14000,rate:420,requiredRespect:30,description:'Turn precious metals into a high-value family enterprise.'},
    {id:'car-dealer',name:'Motor Company',type:'Operations',icon:'▰',cost:18000,rate:520,requiredRespect:45,description:'A legitimate showroom with a profitable service network.'},
    {id:'fashion',name:'Tailor House',type:'Business',icon:'✂',cost:26000,rate:760,requiredRespect:65,description:'Build a respected clothing label across the district.'},
    {id:'bank',name:'Private Bank',type:'Business',icon:'＄',cost:65000,rate:1800,requiredRespect:100,description:'The first pillar of a true financial empire.'}
  ];
  const freeOwnedPlot = landPlots.find(p=>p.owned && !p.built);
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
    setBuildings(list => [...list,{id,name:option.name,type:option.type,level:1,x:plot.x,y:plot.y,icon:option.icon,purchasePrice:option.cost}]);
    setLandPlots(list => list.map(p => p.id === plot.id ? {...p,built:true} : p));
    setSelected(id); setSelectedPlot(null);
    setNotice(`${option.name} is now under your control.`);
  }

  function buyMarketBusiness(option) {
    const targetPlot = freeOwnedPlot;
    if (respect < option.requiredRespect) { setNotice('Requires '+option.requiredRespect+' Respect to acquire '+option.name+'.'); return; }
    if (!targetPlot) { setNotice('Buy and secure an empty plot on the city map first.'); return; }
    if (cash < option.cost) { setNotice('Not enough cash to acquire this business.'); return; }
    const id = Math.max(0,...buildings.map(b=>b.id))+1;
    setCash(v=>v-option.cost);
    setBuildings(list=>[...list,{id,name:option.name,type:option.type,level:1,x:targetPlot.x,y:targetPlot.y,icon:option.icon,purchasePrice:option.cost,marketId:option.id,marketRate:option.rate}]);
    setLandPlots(list=>list.map(p=>p.id===targetPlot.id?{...p,built:true}:p));
    setSelected(id); setTab('empire');
    setNotice(option.name+' acquired. Your new asset is now part of the family portfolio.');
  }
  function sellProperty(buildingId) {
    const target=buildings.find(b=>b.id===buildingId);
    if (!target || target.type==='HQ') return;
    const base=target.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[target.type] || 3000);
    const resale=Math.max(500,Math.round(base*.55+Math.max(0,(target.level||1)-1)*1250));
    setCash(v=>v+resale);
    setBuildings(list=>list.filter(b=>b.id!==buildingId));
    setLandPlots(list=>list.map(p=>p.x===target.x && p.y===target.y?{...p,owned:true,built:false}:p));
    if(selected===buildingId)setSelected(buildings.find(b=>b.type==='HQ')?.id ?? null);
    setNotice(target.name+' sold for $'+resale.toLocaleString('en-US')+'. The land remains in your control.');
  }
  function upgradeProperty(buildingId) {
    const target = buildings.find(b => b.id === buildingId);
    if (!target) return;
    const upgradeCost = (target.level || 1) * 2500;
    if (cash < upgradeCost) { setNotice('Not enough cash for this upgrade. Complete a job first.'); return; }
    setCash(v => v - upgradeCost);
    setBuildings(list => list.map(b => b.id === buildingId ? { ...b, level: (b.level || 1) + 1 } : b));
    setNotice(`${target.name} upgraded. The family grows stronger.`);
    setRespect(v => v + 10);
  }
  function upgrade() { upgradeProperty(selected); }
  const recruitmentOptions = [
    { role: 'Driver', title: 'Getaway Driver', cost: 2500, icon: '▰', perk: 'Cuts job time by 10%', description: 'Knows every alley and escape route.' },
    { role: 'Enforcer', title: 'Street Enforcer', cost: 4000, icon: '◆', perk: '+20% respect from jobs', description: 'Makes the family name carry weight.' },
    { role: 'Accountant', title: 'Family Accountant', cost: 5000, icon: '＄', perk: '+15% cash from jobs', description: 'Keeps the books and finds extra profit.' }
  ];
  function recruitMember(option) {
    if (familyMembers.length >= 5) { setNotice('Your crew is full. Five members maximum for now.'); return; }
    if (cash < option.cost) { setNotice('Not enough cash to recruit this member.'); return; }
    const names = { Driver: ['Louie Fastlane','Mickey Wheels','Joey Shortcut'], Enforcer: ['Big Sal','Rocco Iron','Vinnie Knuckles'], Accountant: ['Eddie Ledger','Frank Numbers','Nicky Books'] };
    const used = familyMembers.filter(m => m.role === option.role).length;
    const name = names[option.role][used % names[option.role].length];
    setCash(v => v - option.cost);
    setFamilyMembers(list => [...list, { id: Date.now(), name, role: option.role, icon: option.icon, level: 1 }]);
    setNotice(`${name} joined the family.`);
  }

  function trainMember(memberId) {
    const member = familyMembers.find(m => m.id === memberId);
    if (!member) return;
    const level = member.level || 1;
    const trainingCost = 1500 * level;
    if (cash < trainingCost) { setNotice('Not enough cash to train this specialist.'); return; }
    setCash(v => v - trainingCost);
    setFamilyMembers(list => list.map(m => m.id === memberId ? { ...m, level: level + 1 } : m));
    setNotice(`${member.name} trained to level ${level + 1}. Their specialty is stronger now.`);
  }

  const availableJobs = [
    { id: 'pickpocket', title: 'Pickpocket on Mulberry Street', description: 'Keep your head down and make your first money on the crowded streets.', duration: 10000, cashReward: 450, respectReward: 1, difficulty: 'STARTER', icon: '♧' },
    { id: 'car-theft', title: 'Steal a Parked Car', description: 'Take a parked car across the district. Your first step into the city’s underworld.', duration: 18000, cashReward: 1200, respectReward: 3, difficulty: 'STARTER', icon: '▰' },
    { id: 'protection-run', title: 'Collect Protection Money', description: "Collect the family's dues from a local business in Little Italy.", duration: 12000, cashReward: 1800, respectReward: 5, difficulty: 'LOW', icon: '◆' },
    { id: 'night-delivery', title: 'Night Delivery', description: 'Move a discreet package across the district before sunrise.', duration: 25000, cashReward: 3500, respectReward: 10, difficulty: 'MEDIUM', icon: '▣' },
    { id: 'rival-surveillance', title: 'Watch the Rivals', description: 'Keep an eye on a rival crew and bring back useful information.', duration: 40000, cashReward: 6000, respectReward: 18, difficulty: 'HIGH', icon: '◉' }
  ];

  function jobLock(job) {
    if (job.id === 'protection-run' && respect < 3) return 'Requires 3 Respect · complete a street job first';
    if (job.id === 'night-delivery' && (respect < 8 || !landPlots.some(p => p.owned || p.built))) return 'Requires 8 Respect and your first owned plot';
    if (job.id === 'rival-surveillance' && (respect < 15 || familyMembers.length < 1)) return 'Requires 15 Respect and at least one crew member';
    return '';
  }

  const storyObjective = (() => {
    const ownsLand = landPlots.some(p => p.owned || p.built);
    if (!ownsLand) return {
      chapter: 'CHAPTER 01 · THE STREETS',
      title: 'Earn $3,000 to buy your first plot',
      detail: 'Make your name on the streets. Buy a piece of Little Italy and turn it into your first hideout.',
      progress: Math.min(100, Math.round(cash / 3000 * 100)),
      status: '$ ' + cash.toLocaleString('en-US') + ' / $ 3,000'
    };
    if (buildings.length < 2) return {
      chapter: 'CHAPTER 02 · A PLACE TO CALL YOUR OWN',
      title: 'Build your first street business',
      detail: 'Your land is secured. Put it to work by constructing a business or operation.',
      progress: 0,
      status: '0 / 1 BUSINESS BUILT'
    };
    if (familyMembers.length === 0) return {
      chapter: 'CHAPTER 03 · THE INNER CIRCLE',
      title: 'Recruit your first specialist',
      detail: 'A growing operation needs trusted people. Bring a driver, enforcer or accountant into the family.',
      progress: 0,
      status: '0 / 1 CREW RECRUITED'
    };
    if (respect < 50) return {
      chapter: 'CHAPTER 04 · A NAME IN THE CITY',
      title: 'Earn 50 Respect',
      detail: 'Your first crew member is in. Complete jobs and make the other families take notice.',
      progress: Math.min(100, Math.round(respect / 50 * 100)),
      status: respect.toLocaleString('en-US') + ' / 50 RESPECT'
    };
    return {
      chapter: 'CHAPTER 05 · THE RISING FAMILY',
      title: 'Expand your territory and operations',
      detail: 'The streets know your name. Claim more land, build more properties and grow your crew into an organisation.',
      progress: Math.min(100, Math.round((buildings.length - 1) / 4 * 100)),
      status: Math.max(0, buildings.length - 1) + ' / 4 PROPERTIES'
    };
  })();

  function startJob(job) {
    if (activeJob) return;
    const lockReason = jobLock(job);
    if (lockReason) { setNotice(lockReason); return; }
    const driverLevels = familyMembers.filter(m => m.role === 'Driver').reduce((n,m) => n + (m.level || 1), 0);
    const enforcerLevels = familyMembers.filter(m => m.role === 'Enforcer').reduce((n,m) => n + (m.level || 1), 0);
    const accountantLevels = familyMembers.filter(m => m.role === 'Accountant').reduce((n,m) => n + (m.level || 1), 0);
    const duration = Math.max(6000, Math.round(job.duration * Math.max(.6, 1 - driverLevels * .05)));
    const cashReward = Math.round(job.cashReward * (1 + accountantLevels * .08));
    const respectReward = Math.round(job.respectReward * (1 + enforcerLevels * .1));
    const startedAt = Date.now();
    setActiveJob({ id: job.id, title: job.title, startedAt, endsAt: startedAt + duration, cashReward, respectReward });
    setJobNow(startedAt);
    setNotice('Your crew is on the move. Stay sharp, Don.');
  }

  function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;
    const cashReward = activeJob.cashReward ?? 1800;
    const respectReward = activeJob.respectReward ?? 5;
    setCash(v => v + cashReward);
    setRespect(v => v + respectReward);
    setActiveJob(null);
    setNotice(`Job completed. +${cashReward.toLocaleString('en-US')} cash and +${respectReward} respect.`);
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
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
      <div className="stat income-stat"><span>HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>↗ Passive earnings</small></div>
    </section>
    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','MARKET'],['family','♟','FAMILY'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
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
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <><div className="property-title"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Select a property</h2><p className="muted">Tap a building or vacant plot on the map.</p></div></div></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>LEVEL {insideBuilding.level} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene"><div className="interior-wall"><span className="wall-sign">MF</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span></div><div className="interior-floor">
        <div className="interior-room-grid">{[['main','⌂','Main Hall','The family gathers here'],['office','▤','Planning Office','Review jobs and city operations'],['vault','＄','Cash Room','Keep the family funds secure'],['crew','♟','Crew Quarters','Your specialists prepare for work']].map(([id,icon,label,desc])=><button key={id} className={'interior-room '+(interiorRoom===id?'selected':'')} onClick={()=>setInteriorRoom(id)}><span>{icon}</span><b>{label}</b><small>{desc}</small></button>)}</div>
        <div className="interior-detail"><p className="eyebrow">CURRENT ROOM</p><h3>{{main:'The Family Hall',office:'Planning Office',vault:'Cash Room',crew:'Crew Quarters'}[interiorRoom]}</h3><p>{{main:'A quiet place behind the city noise. This is where your family story begins.',office:'Plan the next move, track available jobs and build influence across Little Italy.',vault:'Your current family balance is shown below. Every dollar earned moves the empire forward.',crew:'Your trusted specialists rest here between jobs. Recruit and train them to improve operations.'}[interiorRoom]}</p><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(interiorRoom==='crew'?'family':interiorRoom==='office'?'jobs':'city');}}>{interiorRoom==='crew'?'MANAGE THE FAMILY':interiorRoom==='office'?'VIEW AVAILABLE JOBS':'RETURN TO CITY MAP'} ↗</button></div>
      </div></div>
    </div>}
    {tab === 'family' && <section className="simple-panel"><p className="eyebrow">THE INNER CIRCLE</p><h2>Your Family</h2><p className="muted">Recruit specialists to make every operation faster and more profitable.</p><div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div><h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5 || cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div><h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0 ? <div className="empty-crew">You are on your own for now. Earn money on the streets before recruiting your first specialist.</div> : <div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level || 1}</small></div><button className="train-member-button" disabled={cash < 1500 * (member.level || 1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500 * (member.level || 1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div></section>}
    {tab === 'jobs' && <section className="simple-panel"><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p><div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">THE CITY NEVER STOPS TRADING</p><h2>Property & Business Market</h2>
      <p className="muted">Acquire legitimate businesses to grow your hourly income. Every purchase needs an empty plot already secured by your family.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid">{marketOptions.map(option=>{const locked=respect<option.requiredRespect;const canBuy=Boolean(freeOwnedPlot)&&cash>=option.cost&&!locked;return <article className="market-card" key={option.id}><div className="market-card-top"><span className="market-icon">{option.icon}</span><span className="job-type">{option.type.toUpperCase()}</span></div><h3>{option.name}</h3><p className="muted">{option.description}</p><div className="market-stats"><span>HOURLY INCOME</span><b>$ {option.rate.toLocaleString('en-US')} <small>/ hour</small></b></div><div className="detail-row"><span>Acquisition</span><b>$ {option.cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Required respect</span><b>{option.requiredRespect}</b></div><button className="gold-button" disabled={!canBuy} onClick={()=>buyMarketBusiness(option)}>{locked?'LOCKED · NEED RESPECT':!freeOwnedPlot?'NEED EMPTY LAND':cash<option.cost?'NOT ENOUGH CASH':'ACQUIRE BUSINESS ↗'}</button></article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Family Rankings</h2><div className="rank-row"><b>01</b><span>THE BLACK HAND</span><strong>9,840 PWR</strong></div><div className="rank-row"><b>02</b><span>RED CROWN</span><strong>8,210 PWR</strong></div><div className="rank-row you"><b>128</b><span>YOUR FAMILY · KHODERAD</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')} PWR</strong></div></section>}
    {tab !== 'city' && <footer><span>MF © 2026 MAFIA FATHERS</span><span>BUILD YOUR LEGACY. RULE THE UNDERWORLD.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+resale.toLocaleString('en-US')+'. The land remains in your control.');
  }
  function upgradeProperty(buildingId) {
    const target = buildings.find(b => b.id === buildingId);
    if (!target) return;
    const upgradeCost = (target.level || 1) * 2500;
    if (cash < upgradeCost) { setNotice('Not enough cash for this upgrade. Complete a job first.'); return; }
    setCash(v => v - upgradeCost);
    setBuildings(list => list.map(b => b.id === buildingId ? { ...b, level: (b.level || 1) + 1 } : b));
    setNotice(`${target.name} upgraded. The family grows stronger.`);
    setRespect(v => v + 10);
  }
  function upgrade() { upgradeProperty(selected); }
  const recruitmentOptions = [
    { role: 'Driver', title: 'Getaway Driver', cost: 2500, icon: '▰', perk: 'Cuts job time by 10%', description: 'Knows every alley and escape route.' },
    { role: 'Enforcer', title: 'Street Enforcer', cost: 4000, icon: '◆', perk: '+20% respect from jobs', description: 'Makes the family name carry weight.' },
    { role: 'Accountant', title: 'Family Accountant', cost: 5000, icon: '＄', perk: '+15% cash from jobs', description: 'Keeps the books and finds extra profit.' }
  ];
  function recruitMember(option) {
    if (familyMembers.length >= 5) { setNotice('Your crew is full. Five members maximum for now.'); return; }
    if (cash < option.cost) { setNotice('Not enough cash to recruit this member.'); return; }
    const names = { Driver: ['Louie Fastlane','Mickey Wheels','Joey Shortcut'], Enforcer: ['Big Sal','Rocco Iron','Vinnie Knuckles'], Accountant: ['Eddie Ledger','Frank Numbers','Nicky Books'] };
    const used = familyMembers.filter(m => m.role === option.role).length;
    const name = names[option.role][used % names[option.role].length];
    setCash(v => v - option.cost);
    setFamilyMembers(list => [...list, { id: Date.now(), name, role: option.role, icon: option.icon, level: 1 }]);
    setNotice(`${name} joined the family.`);
  }

  function trainMember(memberId) {
    const member = familyMembers.find(m => m.id === memberId);
    if (!member) return;
    const level = member.level || 1;
    const trainingCost = 1500 * level;
    if (cash < trainingCost) { setNotice('Not enough cash to train this specialist.'); return; }
    setCash(v => v - trainingCost);
    setFamilyMembers(list => list.map(m => m.id === memberId ? { ...m, level: level + 1 } : m));
    setNotice(`${member.name} trained to level ${level + 1}. Their specialty is stronger now.`);
  }

  const availableJobs = [
    { id: 'pickpocket', title: 'Pickpocket on Mulberry Street', description: 'Keep your head down and make your first money on the crowded streets.', duration: 10000, cashReward: 450, respectReward: 1, difficulty: 'STARTER', icon: '♧' },
    { id: 'car-theft', title: 'Steal a Parked Car', description: 'Take a parked car across the district. Your first step into the city’s underworld.', duration: 18000, cashReward: 1200, respectReward: 3, difficulty: 'STARTER', icon: '▰' },
    { id: 'protection-run', title: 'Collect Protection Money', description: "Collect the family's dues from a local business in Little Italy.", duration: 12000, cashReward: 1800, respectReward: 5, difficulty: 'LOW', icon: '◆' },
    { id: 'night-delivery', title: 'Night Delivery', description: 'Move a discreet package across the district before sunrise.', duration: 25000, cashReward: 3500, respectReward: 10, difficulty: 'MEDIUM', icon: '▣' },
    { id: 'rival-surveillance', title: 'Watch the Rivals', description: 'Keep an eye on a rival crew and bring back useful information.', duration: 40000, cashReward: 6000, respectReward: 18, difficulty: 'HIGH', icon: '◉' }
  ];

  function jobLock(job) {
    if (job.id === 'protection-run' && respect < 3) return 'Requires 3 Respect · complete a street job first';
    if (job.id === 'night-delivery' && (respect < 8 || !landPlots.some(p => p.owned || p.built))) return 'Requires 8 Respect and your first owned plot';
    if (job.id === 'rival-surveillance' && (respect < 15 || familyMembers.length < 1)) return 'Requires 15 Respect and at least one crew member';
    return '';
  }

  const storyObjective = (() => {
    const ownsLand = landPlots.some(p => p.owned || p.built);
    if (!ownsLand) return {
      chapter: 'CHAPTER 01 · THE STREETS',
      title: 'Earn $3,000 to buy your first plot',
      detail: 'Make your name on the streets. Buy a piece of Little Italy and turn it into your first hideout.',
      progress: Math.min(100, Math.round(cash / 3000 * 100)),
      status: '$ ' + cash.toLocaleString('en-US') + ' / $ 3,000'
    };
    if (buildings.length < 2) return {
      chapter: 'CHAPTER 02 · A PLACE TO CALL YOUR OWN',
      title: 'Build your first street business',
      detail: 'Your land is secured. Put it to work by constructing a business or operation.',
      progress: 0,
      status: '0 / 1 BUSINESS BUILT'
    };
    if (familyMembers.length === 0) return {
      chapter: 'CHAPTER 03 · THE INNER CIRCLE',
      title: 'Recruit your first specialist',
      detail: 'A growing operation needs trusted people. Bring a driver, enforcer or accountant into the family.',
      progress: 0,
      status: '0 / 1 CREW RECRUITED'
    };
    if (respect < 50) return {
      chapter: 'CHAPTER 04 · A NAME IN THE CITY',
      title: 'Earn 50 Respect',
      detail: 'Your first crew member is in. Complete jobs and make the other families take notice.',
      progress: Math.min(100, Math.round(respect / 50 * 100)),
      status: respect.toLocaleString('en-US') + ' / 50 RESPECT'
    };
    return {
      chapter: 'CHAPTER 05 · THE RISING FAMILY',
      title: 'Expand your territory and operations',
      detail: 'The streets know your name. Claim more land, build more properties and grow your crew into an organisation.',
      progress: Math.min(100, Math.round((buildings.length - 1) / 4 * 100)),
      status: Math.max(0, buildings.length - 1) + ' / 4 PROPERTIES'
    };
  })();

  function startJob(job) {
    if (activeJob) return;
    const lockReason = jobLock(job);
    if (lockReason) { setNotice(lockReason); return; }
    const driverLevels = familyMembers.filter(m => m.role === 'Driver').reduce((n,m) => n + (m.level || 1), 0);
    const enforcerLevels = familyMembers.filter(m => m.role === 'Enforcer').reduce((n,m) => n + (m.level || 1), 0);
    const accountantLevels = familyMembers.filter(m => m.role === 'Accountant').reduce((n,m) => n + (m.level || 1), 0);
    const duration = Math.max(6000, Math.round(job.duration * Math.max(.6, 1 - driverLevels * .05)));
    const cashReward = Math.round(job.cashReward * (1 + accountantLevels * .08));
    const respectReward = Math.round(job.respectReward * (1 + enforcerLevels * .1));
    const startedAt = Date.now();
    setActiveJob({ id: job.id, title: job.title, startedAt, endsAt: startedAt + duration, cashReward, respectReward });
    setJobNow(startedAt);
    setNotice('Your crew is on the move. Stay sharp, Don.');
  }

  function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;
    const cashReward = activeJob.cashReward ?? 1800;
    const respectReward = activeJob.respectReward ?? 5;
    setCash(v => v + cashReward);
    setRespect(v => v + respectReward);
    setActiveJob(null);
    setNotice(`Job completed. +${cashReward.toLocaleString('en-US')} cash and +${respectReward} respect.`);
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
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
      <div className="stat income-stat"><span>HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>↗ Passive earnings</small></div>
    </section>
    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['family','♟','FAMILY'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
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
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <><div className="property-title"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Select a property</h2><p className="muted">Tap a building or vacant plot on the map.</p></div></div></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>LEVEL {insideBuilding.level} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene"><div className="interior-wall"><span className="wall-sign">MF</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span></div><div className="interior-floor">
        <div className="interior-room-grid">{[['main','⌂','Main Hall','The family gathers here'],['office','▤','Planning Office','Review jobs and city operations'],['vault','＄','Cash Room','Keep the family funds secure'],['crew','♟','Crew Quarters','Your specialists prepare for work']].map(([id,icon,label,desc])=><button key={id} className={'interior-room '+(interiorRoom===id?'selected':'')} onClick={()=>setInteriorRoom(id)}><span>{icon}</span><b>{label}</b><small>{desc}</small></button>)}</div>
        <div className="interior-detail"><p className="eyebrow">CURRENT ROOM</p><h3>{{main:'The Family Hall',office:'Planning Office',vault:'Cash Room',crew:'Crew Quarters'}[interiorRoom]}</h3><p>{{main:'A quiet place behind the city noise. This is where your family story begins.',office:'Plan the next move, track available jobs and build influence across Little Italy.',vault:'Your current family balance is shown below. Every dollar earned moves the empire forward.',crew:'Your trusted specialists rest here between jobs. Recruit and train them to improve operations.'}[interiorRoom]}</p><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(interiorRoom==='crew'?'family':interiorRoom==='office'?'jobs':'city');}}>{interiorRoom==='crew'?'MANAGE THE FAMILY':interiorRoom==='office'?'VIEW AVAILABLE JOBS':'RETURN TO CITY MAP'} ↗</button></div>
      </div></div>
    </div>}
    {tab === 'family' && <section className="simple-panel"><p className="eyebrow">THE INNER CIRCLE</p><h2>Your Family</h2><p className="muted">Recruit specialists to make every operation faster and more profitable.</p><div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div><h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5 || cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div><h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0 ? <div className="empty-crew">You are on your own for now. Earn money on the streets before recruiting your first specialist.</div> : <div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level || 1}</small></div><button className="train-member-button" disabled={cash < 1500 * (member.level || 1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500 * (member.level || 1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div></section>}
    {tab === 'jobs' && <section className="simple-panel"><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p><div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Family Rankings</h2><div className="rank-row"><b>01</b><span>THE BLACK HAND</span><strong>9,840 PWR</strong></div><div className="rank-row"><b>02</b><span>RED CROWN</span><strong>8,210 PWR</strong></div><div className="rank-row you"><b>128</b><span>YOUR FAMILY · KHODERAD</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')} PWR</strong></div></section>}
    {tab !== 'city' && <footer><span>MF © 2026 MAFIA FATHERS</span><span>BUILD YOUR LEGACY. RULE THE UNDERWORLD.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+resale.toLocaleString('en-US')+'. The land remains in your control.');
  }
  function upgradeProperty(buildingId) {
    const target = buildings.find(b => b.id === buildingId);
    if (!target) return;
    const upgradeCost = (target.level || 1) * 2500;
    if (cash < upgradeCost) { setNotice('Not enough cash for this upgrade. Complete a job first.'); return; }
    setCash(v => v - upgradeCost);
    setBuildings(list => list.map(b => b.id === buildingId ? { ...b, level: (b.level || 1) + 1 } : b));
    setNotice(`${target.name} upgraded. The family grows stronger.`);
    setRespect(v => v + 10);
  }
  function upgrade() { upgradeProperty(selected); }
  const recruitmentOptions = [
    { role: 'Driver', title: 'Getaway Driver', cost: 2500, icon: '▰', perk: 'Cuts job time by 10%', description: 'Knows every alley and escape route.' },
    { role: 'Enforcer', title: 'Street Enforcer', cost: 4000, icon: '◆', perk: '+20% respect from jobs', description: 'Makes the family name carry weight.' },
    { role: 'Accountant', title: 'Family Accountant', cost: 5000, icon: '＄', perk: '+15% cash from jobs', description: 'Keeps the books and finds extra profit.' }
  ];
  function recruitMember(option) {
    if (familyMembers.length >= 5) { setNotice('Your crew is full. Five members maximum for now.'); return; }
    if (cash < option.cost) { setNotice('Not enough cash to recruit this member.'); return; }
    const names = { Driver: ['Louie Fastlane','Mickey Wheels','Joey Shortcut'], Enforcer: ['Big Sal','Rocco Iron','Vinnie Knuckles'], Accountant: ['Eddie Ledger','Frank Numbers','Nicky Books'] };
    const used = familyMembers.filter(m => m.role === option.role).length;
    const name = names[option.role][used % names[option.role].length];
    setCash(v => v - option.cost);
    setFamilyMembers(list => [...list, { id: Date.now(), name, role: option.role, icon: option.icon, level: 1 }]);
    setNotice(`${name} joined the family.`);
  }

  function trainMember(memberId) {
    const member = familyMembers.find(m => m.id === memberId);
    if (!member) return;
    const level = member.level || 1;
    const trainingCost = 1500 * level;
    if (cash < trainingCost) { setNotice('Not enough cash to train this specialist.'); return; }
    setCash(v => v - trainingCost);
    setFamilyMembers(list => list.map(m => m.id === memberId ? { ...m, level: level + 1 } : m));
    setNotice(`${member.name} trained to level ${level + 1}. Their specialty is stronger now.`);
  }

  const availableJobs = [
    { id: 'pickpocket', title: 'Pickpocket on Mulberry Street', description: 'Keep your head down and make your first money on the crowded streets.', duration: 10000, cashReward: 450, respectReward: 1, difficulty: 'STARTER', icon: '♧' },
    { id: 'car-theft', title: 'Steal a Parked Car', description: 'Take a parked car across the district. Your first step into the city’s underworld.', duration: 18000, cashReward: 1200, respectReward: 3, difficulty: 'STARTER', icon: '▰' },
    { id: 'protection-run', title: 'Collect Protection Money', description: "Collect the family's dues from a local business in Little Italy.", duration: 12000, cashReward: 1800, respectReward: 5, difficulty: 'LOW', icon: '◆' },
    { id: 'night-delivery', title: 'Night Delivery', description: 'Move a discreet package across the district before sunrise.', duration: 25000, cashReward: 3500, respectReward: 10, difficulty: 'MEDIUM', icon: '▣' },
    { id: 'rival-surveillance', title: 'Watch the Rivals', description: 'Keep an eye on a rival crew and bring back useful information.', duration: 40000, cashReward: 6000, respectReward: 18, difficulty: 'HIGH', icon: '◉' }
  ];

  function jobLock(job) {
    if (job.id === 'protection-run' && respect < 3) return 'Requires 3 Respect · complete a street job first';
    if (job.id === 'night-delivery' && (respect < 8 || !landPlots.some(p => p.owned || p.built))) return 'Requires 8 Respect and your first owned plot';
    if (job.id === 'rival-surveillance' && (respect < 15 || familyMembers.length < 1)) return 'Requires 15 Respect and at least one crew member';
    return '';
  }

  const storyObjective = (() => {
    const ownsLand = landPlots.some(p => p.owned || p.built);
    if (!ownsLand) return {
      chapter: 'CHAPTER 01 · THE STREETS',
      title: 'Earn $3,000 to buy your first plot',
      detail: 'Make your name on the streets. Buy a piece of Little Italy and turn it into your first hideout.',
      progress: Math.min(100, Math.round(cash / 3000 * 100)),
      status: '$ ' + cash.toLocaleString('en-US') + ' / $ 3,000'
    };
    if (buildings.length < 2) return {
      chapter: 'CHAPTER 02 · A PLACE TO CALL YOUR OWN',
      title: 'Build your first street business',
      detail: 'Your land is secured. Put it to work by constructing a business or operation.',
      progress: 0,
      status: '0 / 1 BUSINESS BUILT'
    };
    if (familyMembers.length === 0) return {
      chapter: 'CHAPTER 03 · THE INNER CIRCLE',
      title: 'Recruit your first specialist',
      detail: 'A growing operation needs trusted people. Bring a driver, enforcer or accountant into the family.',
      progress: 0,
      status: '0 / 1 CREW RECRUITED'
    };
    if (respect < 50) return {
      chapter: 'CHAPTER 04 · A NAME IN THE CITY',
      title: 'Earn 50 Respect',
      detail: 'Your first crew member is in. Complete jobs and make the other families take notice.',
      progress: Math.min(100, Math.round(respect / 50 * 100)),
      status: respect.toLocaleString('en-US') + ' / 50 RESPECT'
    };
    return {
      chapter: 'CHAPTER 05 · THE RISING FAMILY',
      title: 'Expand your territory and operations',
      detail: 'The streets know your name. Claim more land, build more properties and grow your crew into an organisation.',
      progress: Math.min(100, Math.round((buildings.length - 1) / 4 * 100)),
      status: Math.max(0, buildings.length - 1) + ' / 4 PROPERTIES'
    };
  })();

  function startJob(job) {
    if (activeJob) return;
    const lockReason = jobLock(job);
    if (lockReason) { setNotice(lockReason); return; }
    const driverLevels = familyMembers.filter(m => m.role === 'Driver').reduce((n,m) => n + (m.level || 1), 0);
    const enforcerLevels = familyMembers.filter(m => m.role === 'Enforcer').reduce((n,m) => n + (m.level || 1), 0);
    const accountantLevels = familyMembers.filter(m => m.role === 'Accountant').reduce((n,m) => n + (m.level || 1), 0);
    const duration = Math.max(6000, Math.round(job.duration * Math.max(.6, 1 - driverLevels * .05)));
    const cashReward = Math.round(job.cashReward * (1 + accountantLevels * .08));
    const respectReward = Math.round(job.respectReward * (1 + enforcerLevels * .1));
    const startedAt = Date.now();
    setActiveJob({ id: job.id, title: job.title, startedAt, endsAt: startedAt + duration, cashReward, respectReward });
    setJobNow(startedAt);
    setNotice('Your crew is on the move. Stay sharp, Don.');
  }

  function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;
    const cashReward = activeJob.cashReward ?? 1800;
    const respectReward = activeJob.respectReward ?? 5;
    setCash(v => v + cashReward);
    setRespect(v => v + respectReward);
    setActiveJob(null);
    setNotice(`Job completed. +${cashReward.toLocaleString('en-US')} cash and +${respectReward} respect.`);
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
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
      <div className="stat income-stat"><span>HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>↗ Passive earnings</small></div>
    </section>
    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','MARKET'],['family','♟','FAMILY'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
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
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <><div className="property-title"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Select a property</h2><p className="muted">Tap a building or vacant plot on the map.</p></div></div></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>LEVEL {insideBuilding.level} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene"><div className="interior-wall"><span className="wall-sign">MF</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span></div><div className="interior-floor">
        <div className="interior-room-grid">{[['main','⌂','Main Hall','The family gathers here'],['office','▤','Planning Office','Review jobs and city operations'],['vault','＄','Cash Room','Keep the family funds secure'],['crew','♟','Crew Quarters','Your specialists prepare for work']].map(([id,icon,label,desc])=><button key={id} className={'interior-room '+(interiorRoom===id?'selected':'')} onClick={()=>setInteriorRoom(id)}><span>{icon}</span><b>{label}</b><small>{desc}</small></button>)}</div>
        <div className="interior-detail"><p className="eyebrow">CURRENT ROOM</p><h3>{{main:'The Family Hall',office:'Planning Office',vault:'Cash Room',crew:'Crew Quarters'}[interiorRoom]}</h3><p>{{main:'A quiet place behind the city noise. This is where your family story begins.',office:'Plan the next move, track available jobs and build influence across Little Italy.',vault:'Your current family balance is shown below. Every dollar earned moves the empire forward.',crew:'Your trusted specialists rest here between jobs. Recruit and train them to improve operations.'}[interiorRoom]}</p><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(interiorRoom==='crew'?'family':interiorRoom==='office'?'jobs':'city');}}>{interiorRoom==='crew'?'MANAGE THE FAMILY':interiorRoom==='office'?'VIEW AVAILABLE JOBS':'RETURN TO CITY MAP'} ↗</button></div>
      </div></div>
    </div>}
    {tab === 'family' && <section className="simple-panel"><p className="eyebrow">THE INNER CIRCLE</p><h2>Your Family</h2><p className="muted">Recruit specialists to make every operation faster and more profitable.</p><div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div><h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5 || cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div><h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0 ? <div className="empty-crew">You are on your own for now. Earn money on the streets before recruiting your first specialist.</div> : <div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level || 1}</small></div><button className="train-member-button" disabled={cash < 1500 * (member.level || 1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500 * (member.level || 1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div></section>}
    {tab === 'jobs' && <section className="simple-panel"><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p><div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">THE CITY NEVER STOPS TRADING</p><h2>Property & Business Market</h2>
      <p className="muted">Acquire legitimate businesses to grow your hourly income. Every purchase needs an empty plot already secured by your family.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid">{marketOptions.map(option=>{const locked=respect<option.requiredRespect;const canBuy=Boolean(freeOwnedPlot)&&cash>=option.cost&&!locked;return <article className="market-card" key={option.id}><div className="market-card-top"><span className="market-icon">{option.icon}</span><span className="job-type">{option.type.toUpperCase()}</span></div><h3>{option.name}</h3><p className="muted">{option.description}</p><div className="market-stats"><span>HOURLY INCOME</span><b>$ {option.rate.toLocaleString('en-US')} <small>/ hour</small></b></div><div className="detail-row"><span>Acquisition</span><b>$ {option.cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Required respect</span><b>{option.requiredRespect}</b></div><button className="gold-button" disabled={!canBuy} onClick={()=>buyMarketBusiness(option)}>{locked?'LOCKED · NEED RESPECT':!freeOwnedPlot?'NEED EMPTY LAND':cash<option.cost?'NOT ENOUGH CASH':'ACQUIRE BUSINESS ↗'}</button></article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Family Rankings</h2><div className="rank-row"><b>01</b><span>THE BLACK HAND</span><strong>9,840 PWR</strong></div><div className="rank-row"><b>02</b><span>RED CROWN</span><strong>8,210 PWR</strong></div><div className="rank-row you"><b>128</b><span>YOUR FAMILY · KHODERAD</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')} PWR</strong></div></section>}
    {tab !== 'city' && <footer><span>MF © 2026 MAFIA FATHERS</span><span>BUILD YOUR LEGACY. RULE THE UNDERWORLD.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+resale.toLocaleString('en-US')+'. The land remains in your control.');
  }
  function upgradeProperty(buildingId) {
    const target = buildings.find(b => b.id === buildingId);
    if (!target) return;
    const upgradeCost = (target.level || 1) * 2500;
    if (cash < upgradeCost) { setNotice('Not enough cash for this upgrade. Complete a job first.'); return; }
    setCash(v => v - upgradeCost);
    setBuildings(list => list.map(b => b.id === buildingId ? { ...b, level: (b.level || 1) + 1 } : b));
    setNotice(`${target.name} upgraded. The family grows stronger.`);
    setRespect(v => v + 10);
  }
  function upgrade() { upgradeProperty(selected); }
  const recruitmentOptions = [
    { role: 'Driver', title: 'Getaway Driver', cost: 2500, icon: '▰', perk: 'Cuts job time by 10%', description: 'Knows every alley and escape route.' },
    { role: 'Enforcer', title: 'Street Enforcer', cost: 4000, icon: '◆', perk: '+20% respect from jobs', description: 'Makes the family name carry weight.' },
    { role: 'Accountant', title: 'Family Accountant', cost: 5000, icon: '＄', perk: '+15% cash from jobs', description: 'Keeps the books and finds extra profit.' }
  ];
  function recruitMember(option) {
    if (familyMembers.length >= 5) { setNotice('Your crew is full. Five members maximum for now.'); return; }
    if (cash < option.cost) { setNotice('Not enough cash to recruit this member.'); return; }
    const names = { Driver: ['Louie Fastlane','Mickey Wheels','Joey Shortcut'], Enforcer: ['Big Sal','Rocco Iron','Vinnie Knuckles'], Accountant: ['Eddie Ledger','Frank Numbers','Nicky Books'] };
    const used = familyMembers.filter(m => m.role === option.role).length;
    const name = names[option.role][used % names[option.role].length];
    setCash(v => v - option.cost);
    setFamilyMembers(list => [...list, { id: Date.now(), name, role: option.role, icon: option.icon, level: 1 }]);
    setNotice(`${name} joined the family.`);
  }

  function trainMember(memberId) {
    const member = familyMembers.find(m => m.id === memberId);
    if (!member) return;
    const level = member.level || 1;
    const trainingCost = 1500 * level;
    if (cash < trainingCost) { setNotice('Not enough cash to train this specialist.'); return; }
    setCash(v => v - trainingCost);
    setFamilyMembers(list => list.map(m => m.id === memberId ? { ...m, level: level + 1 } : m));
    setNotice(`${member.name} trained to level ${level + 1}. Their specialty is stronger now.`);
  }

  const availableJobs = [
    { id: 'pickpocket', title: 'Pickpocket on Mulberry Street', description: 'Keep your head down and make your first money on the crowded streets.', duration: 10000, cashReward: 450, respectReward: 1, difficulty: 'STARTER', icon: '♧' },
    { id: 'car-theft', title: 'Steal a Parked Car', description: 'Take a parked car across the district. Your first step into the city’s underworld.', duration: 18000, cashReward: 1200, respectReward: 3, difficulty: 'STARTER', icon: '▰' },
    { id: 'protection-run', title: 'Collect Protection Money', description: "Collect the family's dues from a local business in Little Italy.", duration: 12000, cashReward: 1800, respectReward: 5, difficulty: 'LOW', icon: '◆' },
    { id: 'night-delivery', title: 'Night Delivery', description: 'Move a discreet package across the district before sunrise.', duration: 25000, cashReward: 3500, respectReward: 10, difficulty: 'MEDIUM', icon: '▣' },
    { id: 'rival-surveillance', title: 'Watch the Rivals', description: 'Keep an eye on a rival crew and bring back useful information.', duration: 40000, cashReward: 6000, respectReward: 18, difficulty: 'HIGH', icon: '◉' }
  ];

  function jobLock(job) {
    if (job.id === 'protection-run' && respect < 3) return 'Requires 3 Respect · complete a street job first';
    if (job.id === 'night-delivery' && (respect < 8 || !landPlots.some(p => p.owned || p.built))) return 'Requires 8 Respect and your first owned plot';
    if (job.id === 'rival-surveillance' && (respect < 15 || familyMembers.length < 1)) return 'Requires 15 Respect and at least one crew member';
    return '';
  }

  const storyObjective = (() => {
    const ownsLand = landPlots.some(p => p.owned || p.built);
    if (!ownsLand) return {
      chapter: 'CHAPTER 01 · THE STREETS',
      title: 'Earn $3,000 to buy your first plot',
      detail: 'Make your name on the streets. Buy a piece of Little Italy and turn it into your first hideout.',
      progress: Math.min(100, Math.round(cash / 3000 * 100)),
      status: '$ ' + cash.toLocaleString('en-US') + ' / $ 3,000'
    };
    if (buildings.length < 2) return {
      chapter: 'CHAPTER 02 · A PLACE TO CALL YOUR OWN',
      title: 'Build your first street business',
      detail: 'Your land is secured. Put it to work by constructing a business or operation.',
      progress: 0,
      status: '0 / 1 BUSINESS BUILT'
    };
    if (familyMembers.length === 0) return {
      chapter: 'CHAPTER 03 · THE INNER CIRCLE',
      title: 'Recruit your first specialist',
      detail: 'A growing operation needs trusted people. Bring a driver, enforcer or accountant into the family.',
      progress: 0,
      status: '0 / 1 CREW RECRUITED'
    };
    if (respect < 50) return {
      chapter: 'CHAPTER 04 · A NAME IN THE CITY',
      title: 'Earn 50 Respect',
      detail: 'Your first crew member is in. Complete jobs and make the other families take notice.',
      progress: Math.min(100, Math.round(respect / 50 * 100)),
      status: respect.toLocaleString('en-US') + ' / 50 RESPECT'
    };
    return {
      chapter: 'CHAPTER 05 · THE RISING FAMILY',
      title: 'Expand your territory and operations',
      detail: 'The streets know your name. Claim more land, build more properties and grow your crew into an organisation.',
      progress: Math.min(100, Math.round((buildings.length - 1) / 4 * 100)),
      status: Math.max(0, buildings.length - 1) + ' / 4 PROPERTIES'
    };
  })();

  function startJob(job) {
    if (activeJob) return;
    const lockReason = jobLock(job);
    if (lockReason) { setNotice(lockReason); return; }
    const driverLevels = familyMembers.filter(m => m.role === 'Driver').reduce((n,m) => n + (m.level || 1), 0);
    const enforcerLevels = familyMembers.filter(m => m.role === 'Enforcer').reduce((n,m) => n + (m.level || 1), 0);
    const accountantLevels = familyMembers.filter(m => m.role === 'Accountant').reduce((n,m) => n + (m.level || 1), 0);
    const duration = Math.max(6000, Math.round(job.duration * Math.max(.6, 1 - driverLevels * .05)));
    const cashReward = Math.round(job.cashReward * (1 + accountantLevels * .08));
    const respectReward = Math.round(job.respectReward * (1 + enforcerLevels * .1));
    const startedAt = Date.now();
    setActiveJob({ id: job.id, title: job.title, startedAt, endsAt: startedAt + duration, cashReward, respectReward });
    setJobNow(startedAt);
    setNotice('Your crew is on the move. Stay sharp, Don.');
  }

  function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;
    const cashReward = activeJob.cashReward ?? 1800;
    const respectReward = activeJob.respectReward ?? 5;
    setCash(v => v + cashReward);
    setRespect(v => v + respectReward);
    setActiveJob(null);
    setNotice(`Job completed. +${cashReward.toLocaleString('en-US')} cash and +${respectReward} respect.`);
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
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
      <div className="stat income-stat"><span>HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>↗ Passive earnings</small></div>
    </section>
    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['family','♟','FAMILY'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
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
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <><div className="property-title"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Select a property</h2><p className="muted">Tap a building or vacant plot on the map.</p></div></div></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>LEVEL {insideBuilding.level} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene"><div className="interior-wall"><span className="wall-sign">MF</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span></div><div className="interior-floor">
        <div className="interior-room-grid">{[['main','⌂','Main Hall','The family gathers here'],['office','▤','Planning Office','Review jobs and city operations'],['vault','＄','Cash Room','Keep the family funds secure'],['crew','♟','Crew Quarters','Your specialists prepare for work']].map(([id,icon,label,desc])=><button key={id} className={'interior-room '+(interiorRoom===id?'selected':'')} onClick={()=>setInteriorRoom(id)}><span>{icon}</span><b>{label}</b><small>{desc}</small></button>)}</div>
        <div className="interior-detail"><p className="eyebrow">CURRENT ROOM</p><h3>{{main:'The Family Hall',office:'Planning Office',vault:'Cash Room',crew:'Crew Quarters'}[interiorRoom]}</h3><p>{{main:'A quiet place behind the city noise. This is where your family story begins.',office:'Plan the next move, track available jobs and build influence across Little Italy.',vault:'Your current family balance is shown below. Every dollar earned moves the empire forward.',crew:'Your trusted specialists rest here between jobs. Recruit and train them to improve operations.'}[interiorRoom]}</p><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(interiorRoom==='crew'?'family':interiorRoom==='office'?'jobs':'city');}}>{interiorRoom==='crew'?'MANAGE THE FAMILY':interiorRoom==='office'?'VIEW AVAILABLE JOBS':'RETURN TO CITY MAP'} ↗</button></div>
      </div></div>
    </div>}
    {tab === 'family' && <section className="simple-panel"><p className="eyebrow">THE INNER CIRCLE</p><h2>Your Family</h2><p className="muted">Recruit specialists to make every operation faster and more profitable.</p><div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div><h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5 || cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div><h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0 ? <div className="empty-crew">You are on your own for now. Earn money on the streets before recruiting your first specialist.</div> : <div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level || 1}</small></div><button className="train-member-button" disabled={cash < 1500 * (member.level || 1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500 * (member.level || 1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div></section>}
    {tab === 'jobs' && <section className="simple-panel"><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p><div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Family Rankings</h2><div className="rank-row"><b>01</b><span>THE BLACK HAND</span><strong>9,840 PWR</strong></div><div className="rank-row"><b>02</b><span>RED CROWN</span><strong>8,210 PWR</strong></div><div className="rank-row you"><b>128</b><span>YOUR FAMILY · KHODERAD</span><strong>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')} PWR</strong></div></section>}
    {tab !== 'city' && <footer><span>MF © 2026 MAFIA FATHERS</span><span>BUILD YOUR LEGACY. RULE THE UNDERWORLD.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}