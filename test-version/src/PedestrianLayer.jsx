import { useEffect } from 'react';

// Ambient pedestrian population for the shared isometric city map.
// Rendered directly into the map SVG so pedestrians share its camera and scale.
export default function PedestrianLayer() {
  useEffect(() => {
    let observer;
    let frame = 0;
    let svg = null;
    let layer = null;
    let orientationGroup = null;
    let agents = [];
    let last = 0;
    const isMobileMap = typeof navigator !== 'undefined' && (
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) ||
      (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    );
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs = {}) => {
      const node = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
      return node;
    };
    const colors = ['#e34f55','#3989c5','#e7a83d','#5a9b61','#8b69b6','#e17ca8','#e8e4d8','#3f596b','#c87945','#48a9a5','#d7c24c','#66717c'];
    const skin = ['#f1c7a2','#d9a17c','#b97855','#f4d2b5','#8c583f','#e8b895'];
    const hair = ['#30251f','#51372b','#17191d','#b88b4e','#d4c2a2','#5b4639'];
    const routes = [];
    const verticals = [630,962,1294,1626,1958];
    const horizontals = [650,990,1330,1670,2010];
    // Walkways are set outside the car lanes; no pedestrian is ever placed on a road lane.
    horizontals.forEach((y, ri) => {
      verticals.forEach((x, ci) => {
        const left = x + 24, right = (verticals[ci + 1] || x + 332) - 24;
        if (right > left) routes.push([[left,y-24],[right,y-24],[right,y+24],[left,y+24]]);
      });
    });
    verticals.forEach((x, ci) => {
      horizontals.forEach((y, ri) => {
        const top = y + 24, bottom = (horizontals[ri + 1] || y + 430) - 24;
        if (bottom > top) routes.push([[x-24,top],[x+24,top],[x+24,bottom],[x-24,bottom]]);
      });
    });
    const officialZones = [[1144,545],[450,545],[1650,545],[450,975],[1800,1405],[1144,545]];
    const homeZones = [[420,445],[760,445],[1080,875],[1450,875],[1780,875],[2110,875],[760,1305],[1450,1735],[1780,2165],[2110,2595]];
    function character(id, groupSize) {
      const g = make('g', { class: 'ambient-pedestrian', 'data-person': id });
      const body = make('g', { transform: 'translate(0 0)' });
      const shirt = colors[id % colors.length], complexion = skin[(id * 3) % skin.length], hairstyle = hair[(id * 5) % hair.length];
      body.append(
        make('ellipse', {cx:0,cy:3,rx:7,ry:3,fill:'#14221a',opacity:.28}),
        make('path', {d:'M-4 -1 L-5 8 L-2 9 L0 2 L2 9 L5 8 L4 -1Z',fill:id%4===0?'#344b68':'#30343b'}),
        make('path', {d:'M-5 -12 Q-8 -10 -7 -3 L-5 1 L5 1 L7 -3 Q8 -10 5 -12Z',fill:shirt,stroke:'#26343a','stroke-width':.8}),
        make('path', {d:'M-5 -10L-8 -5L-6 -2M5 -10L8 -5L6 -2',fill:'none',stroke:shirt,'stroke-width':2.4,'stroke-linecap':'round'}),
        make('circle', {cx:0,cy:-16,r:4.7,fill:complexion,stroke:'#684b3b','stroke-width':.6}),
        make('path', {d:'M-4.5 -17Q-4 -23 1 -22Q5 -21 5 -17Q1 -19 -2 -17Z',fill:hairstyle}),
        make('path', {d:'M-2 -10L0 -7L2 -10',fill:'none',stroke:'#f4e8d4','stroke-width':.7,opacity:.8})
      );
      if (id % 7 === 0) body.append(make('path',{d:'M5 -10L9 -7L7 1',fill:'none',stroke:'#a36b40','stroke-width':1.5}));
      if (id % 9 === 0) body.append(make('circle',{cx:0,cy:-16,r:5.2,fill:'none',stroke:'#d9c6a2','stroke-width':.8}));
      g.append(body);
      if (groupSize > 1) g.setAttribute('data-group', String(groupSize));
      return g;
    }
    function setup(target) {
      if (layer && layer.isConnected) return;
      svg = target;
      layer = make('g', { class: 'ambient-pedestrian-layer', 'pointer-events':'none' });
      orientationGroup = make('g', { transform:'translate(3500 0) rotate(90)' });
      orientationGroup.append(layer);
      const defs = make('defs');
      const shadow = make('filter',{id:'pedestrian-soft-shadow',x:'-50%',y:'-50%',width:'200%',height:'200%'});
      shadow.append(make('feGaussianBlur',{stdDeviation:'1.2'}));
      defs.append(shadow);
      svg.append(defs, orientationGroup);
      agents = Array.from({length:isMobileMap?18:60},(_,id)=>{
        const routeIndex = (id * 7 + Math.floor(id/5)) % routes.length;
        const route = routes[routeIndex];
        const groupSize = id % 11 === 0 ? 3 : id % 7 === 0 ? 2 : 1;
        const g = character(id, groupSize);
        const dot = (id * 37) % 100 / 100;
        const a = route[0], b = route[1], c = route[2], d = route[3];
        const points = [a,b,c,d];
        const lengths = points.map((p,i)=>Math.hypot(points[(i+1)%4][0]-p[0],points[(i+1)%4][1]-p[1]));
        const total = lengths.reduce((s,n)=>s+n,0);
        const progress = total * dot;
        const person = {id,g,route:points,lengths,total,progress,speed: id%4===0?17: id%3===0?22:27,stopUntil:0,homeUntil:0,zone:null,phase:id%6};
        layer.append(g);
        return person;
      });
      // Government entrances get denser foot traffic, capped at five people at once.
      officialZones.forEach((zone, zi)=>{
        for(let n=0;n<5;n++){
          const person=agents[(zi*9+n*3)%agents.length];
          person.zone=zone;
          person.progress=(person.progress+person.total*.17)%person.total;
        }
      });
      if(isMobileMap)agents.forEach(person=>{
        const [x,y]=locate(person);
        person.g.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1.05)`);
      });
    }
    const locate = (person) => {
      let d=person.progress%person.total, seg=0;
      while(seg<3 && d>=person.lengths[seg]) { d-=person.lengths[seg]; seg++; }
      const a=person.route[seg], b=person.route[(seg+1)%4], t=d/(person.lengths[seg]||1);
      return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    };
    const tick = now => {
      if (!layer?.isConnected) return;
      const dt=Math.min(.05,(now-(last||now))/1000); last=now;
      agents.forEach(person=>{
        if (person.stopUntil>now) return;
        if (person.homeUntil>now) { person.g.setAttribute('opacity','0'); return; }
        person.g.setAttribute('opacity','1');
        person.progress=(person.progress+person.speed*dt)%person.total;
        const [x,y]=locate(person);
        // Occasional pauses at crossings, benches and public-building entrances.
        if (Math.floor(now/1000+person.id*13)%31===0 && person.phase===Math.floor(now/1000)%6) person.stopUntil=now+1800+(person.id%3)*900;
        // A small number periodically disappear briefly at nearby residential entrances.
        if (person.id%8===0 && Math.floor(now/1000+person.id*7)%97===0) {
          person.homeUntil=now+4200;
          person.g.setAttribute('opacity','0');
        }
        const angle=Math.atan2(person.route[(Math.floor(0))][1]-person.route[0][1],person.route[1][0]-person.route[0][0]);
        person.g.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1.05) rotate(${Math.sin(now/700+person.id)*5})`);
        person.g.setAttribute('data-near-home',homeZones.some(([hx,hy])=>Math.hypot(x-hx,y-hy)<85)?'yes':'no');
      });
      frame=requestAnimationFrame(tick);
    };
    const findMap = () => {
      const target=document.querySelector('svg.ios-city-map');
      if(target && target!==svg) setup(target);
    };
    findMap();
    observer=new MutationObserver(findMap);
    observer.observe(document.getElementById('root')||document.body,{childList:true,subtree:true});
    if(!isMobileMap)frame=requestAnimationFrame(tick);
    return ()=>{
      observer?.disconnect();
      cancelAnimationFrame(frame);
      orientationGroup?.remove();
      layer?.remove();
      svg?.querySelector('#pedestrian-soft-shadow')?.remove();
    };
  },[]);
  return null;
}
