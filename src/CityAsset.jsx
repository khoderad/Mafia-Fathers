import React from 'react';

/**
 * Nexora City isometric asset kit.
 * Original SVG artwork inspired by polished mobile city-builder visuals.
 * Coordinates are local to one 130 × 176 quarter-block tile.
 */
export default function CityAsset({ type = 'home', label = '', night = false }) {
  const palette = {
    home: ['#f2dfbd', '#c99b70', '#9c6348', '#b84f3e'],
    largeHome: ['#f5e5c7', '#d2a06e', '#a96e4c', '#bd5946'],
    shop: ['#f2dfbd', '#c8a77b', '#8d684e', '#d65c48'],
    gunshop: ['#d9d4c2', '#9b927e', '#5c5b52', '#7b5946'],
    hospital: ['#e7f0ed', '#a9c5c6', '#587c8a', '#d74d4b'],
    police: ['#e4edf0', '#9ab5c4', '#496a85', '#e3bd5a'],
    townhall: ['#f1e4c8', '#cbb68c', '#927d5b', '#b59a6b'],
    bank: ['#f3e8d0', '#c8b58c', '#88775d', '#d3b45f'],
    court: ['#eee5d3', '#c8b99a', '#8c7c62', '#b7a17b'],
    tower: ['#b9d8df', '#76a9b5', '#376b7c', '#e5d7b4'],
    factory: ['#c5d0c8', '#8d9d98', '#596f6d', '#d4ae62'],
    realtor: ['#f1dfbd', '#c4a276', '#87694b', '#527b58'],
    club: ['#3d4c69', '#27364f', '#17263d', '#d77cf0'],
    casino: ['#b28a50', '#79532f', '#493528', '#e7c56d'],
    taxi: ['#f1cb55', '#d9a92f', '#88652b', '#e9e2c9'],
  }[type] || ['#eadfc8', '#c4a47b', '#86674e', '#a8bd91'];
  const [front, roof, side, accent] = palette;
  const isPark = type === 'park' || type === 'green';
  const isTall = type === 'tower';
  const civic = ['townhall', 'bank', 'court'].includes(type);
  const service = ['hospital', 'police'].includes(type);
  const commercial = ['shop', 'gunshop', 'club', 'casino'].includes(type);
  const floors = isTall ? 7 : type === 'largeHome' ? 3 : civic || service ? 2 : 1;

  if (isPark) return <g className="nc-asset nc-asset-park">
    <ellipse cx="66" cy="145" rx="57" ry="13" fill="#243b2b" opacity=".22"/>
    <path d="M7 132 28 111 120 111 99 151 7 151Z" fill="#b9a982" stroke="#e8d7aa" strokeWidth="2"/>
    <path d="M18 127 39 113 108 113 88 143 18 143Z" fill="#6e9a59"/>
    <path d="M22 129Q45 115 67 128T105 126" fill="none" stroke="#e9d8a8" strokeWidth="7" strokeLinecap="round"/>
    {[{x:36,y:91,r:18},{x:66,y:78,r:24},{x:91,y:98,r:18},{x:51,y:111,r:14},{x:83,y:115,r:15}].map((t,i)=><g key={i}>
      <path d={`M${t.x} ${t.y+18}v25`} stroke="#77563b" strokeWidth="7"/>
      <circle cx={t.x+2} cy={t.y-2} r={t.r} fill={['#477d48','#5c914d','#3f7546','#72a65b','#528b4d'][i]} stroke="#a8c77d" strokeWidth="2"/>
      <circle cx={t.x-5} cy={t.y-7} r={t.r*.42} fill="#a5c779" opacity=".55"/>
    </g>)}
    <rect x="17" y="135" width="17" height="4" rx="2" fill="#e9d8a8"/>
    <rect x="93" y="135" width="13" height="4" rx="2" fill="#e9d8a8"/>
    <text x="66" y="169" textAnchor="middle" className="nc-asset-label">{label}</text>
  </g>;

  return <g className={`nc-asset nc-asset-${type}`}>
    <ellipse cx="66" cy="148" rx={isTall?43:55} ry="12" fill="#15241d" opacity=".3"/>
    <path d="M7 135 29 116 119 116 97 155 7 155Z" fill="#b5a27c" stroke="#ead9b4" strokeWidth="2"/>
    <path d="M15 135 32 121 110 121 93 149 15 149Z" fill="#879b70" opacity=".8"/>
    {isTall ? <>
      <path d="M38 43 82 43 101 29 58 29Z" fill={roof} stroke="#d7e8e4" strokeWidth="2"/>
      <path d="M82 43 101 29 101 137 82 151Z" fill={side} stroke="#294e5b" strokeWidth="2"/>
      <path d="M38 43 82 43 82 151 38 151Z" fill={front} stroke="#e2ece4" strokeWidth="2"/>
      <path d="M52 43 52 24 72 24 72 43" fill={roof} stroke="#dcebe5" strokeWidth="2"/>
      {Array.from({length:7},(_,i)=><g key={i}>
        <path d={`M43 ${56+i*13}H78`} stroke="#e2f1e9" strokeWidth="2" opacity=".8"/>
        <path d={`M48 ${48+i*13}v7M62 ${48+i*13}v7M74 ${48+i*13}v7`} stroke="#4f8795" strokeWidth="6"/>
        <path d={`M85 ${58+i*13}l11 -8`} stroke="#a8d1d5" strokeWidth="4"/>
      </g>)}
      <path d="M31 151H105" stroke="#f1e2c4" strokeWidth="4"/>
    </> : <>
      {civic && <>
        <path d="M17 76 65 43 113 76Z" fill={roof} stroke="#816f55" strokeWidth="2"/>
        <path d="M26 76H104V139H26Z" fill={front} stroke="#8f8067" strokeWidth="2"/>
        <path d="M104 76 116 67V130L104 139Z" fill={side}/>
        {Array.from({length:5},(_,i)=><g key={i}>
          <path d={`M${36+i*15} 83v53`} stroke="#f7edda" strokeWidth="7"/>
          <path d={`M${33+i*15} 83h13`} stroke="#a28d6c" strokeWidth="3"/>
        </g>)}
        <path d="M20 78H110" stroke="#f5e9d2" strokeWidth="5"/>
        <path d="M58 48q8 -20 16 0" fill="#c6d9d2" stroke="#8c9f91" strokeWidth="2"/>
      </>}
      {service && <>
        <path d="M25 67H91V140H25Z" fill={front} stroke="#647c83" strokeWidth="2"/>
        <path d="M91 67 109 54V126L91 140Z" fill={side}/>
        <path d="M17 68 39 44H109L91 68Z" fill={roof}/>
        <path d="M17 68H109" stroke="#f1f0df" strokeWidth="4"/>
        {Array.from({length:3},(_,i)=><g key={i}>
          <rect x={33+i*18} y="83" width="11" height="17" rx="2" fill="#5b91a2"/>
          <rect x={33+i*18} y="108" width="11" height="17" rx="2" fill="#5b91a2"/>
        </g>)}
        {type==='hospital'?<path d="M57 47h15v8h8v15h-8v8H57v-8h-8V55h8Z" fill="#d84e4b" stroke="#fff1df" strokeWidth="2"/>:<path d="M61 38 72 49 61 60 50 49Z" fill="#e7c56c" stroke="#fff0d6" strokeWidth="2"/>}
      </>}
      {commercial && <>
        <path d="M23 77H94V140H23Z" fill={front} stroke="#806d54" strokeWidth="2"/>
        <path d="M94 77 112 63V126L94 140Z" fill={side}/>
        <path d="M15 77 37 51H112L94 77Z" fill={roof} stroke="#f1e2c4" strokeWidth="2"/>
        <rect x="28" y="88" width="62" height="16" rx="2" fill={accent}/>
        {Array.from({length:5},(_,i)=><path key={i} d={`M${30+i*12} 88v16`} stroke="#fff2dc" strokeWidth="4"/>)}
        <rect x="39" y="110" width="39" height="29" fill="#5e91a0" stroke="#f3e7d2" strokeWidth="3"/>
        <path d="M58 110v29M39 124h39" stroke="#d8e9df" strokeWidth="2"/>
      </>}
      {!civic&&!service&&!commercial && <>
        <path d="M24 77H91V140H24Z" fill={front} stroke="#8c765e" strokeWidth="2"/>
        <path d="M91 77 111 62V126L91 140Z" fill={side}/>
        <path d="M15 77 43 43 111 63 91 91Z" fill={roof} stroke="#735d48" strokeWidth="2"/>
        <path d="M43 43v15l48 33V91Z" fill={accent} opacity=".7"/>
        {Array.from({length:Math.max(2,floors)},(_,i)=><g key={i}>
          <rect x={34+(i%2)*30} y={86+Math.floor(i/2)*19} width="15" height="16" rx="2" fill="#76a9b6" stroke="#e6e3d2" strokeWidth="2"/>
          <path d={`M${34+(i%2)*30} ${94+Math.floor(i/2)*19}h15`} stroke="#eaf0e5" strokeWidth="1.5"/>
        </g>)}
        <rect x="55" y="116" width="17" height="24" fill="#71543d"/>
      </>}
      {type==='factory'&&<>
        <path d="M21 83 44 66 44 82 67 65 67 82 93 64V140H21Z" fill={front} stroke="#6b7b76" strokeWidth="2"/>
        <path d="M32 66V35H46V72M76 65V28H91V67" fill={side} stroke="#e0e1d2" strokeWidth="3"/>
        <rect x="34" y="100" width="17" height="22" fill="#456a75"/><rect x="64" y="100" width="17" height="22" fill="#456a75"/>
        <path d="M22 85H94" stroke={accent} strokeWidth="5"/>
      </>}
      {type==='taxi'&&<>
        <path d="M22 110 35 82H86L105 111 108 134H17Z" fill="#e2b83e" stroke="#755c2d" strokeWidth="3"/>
        <path d="M39 85H81L92 108H29Z" fill="#8bb4bd" stroke="#f1e6ce" strokeWidth="3"/>
        <rect x="52" y="70" width="23" height="13" rx="3" fill="#f3d45b" stroke="#755c2d" strokeWidth="2"/>
        <circle cx="37" cy="133" r="9" fill="#202b2b" stroke="#e7ddc7" strokeWidth="3"/><circle cx="88" cy="133" r="9" fill="#202b2b" stroke="#e7ddc7" strokeWidth="3"/>
      </>}
      {type==='realtor'&&<>
        <path d="M13 105 65 40 117 105Z" fill="#c6ad79" stroke="#f0dfb8" strokeWidth="3"/>
        <path d="M29 94 65 61 101 94V140H29Z" fill="#e8d8b9" stroke="#8c795f" strokeWidth="3"/>
        <path d="M22 94 65 52 108 94" fill="none" stroke="#416c4d" strokeWidth="8"/>
      </>}
      {(type==='club'||type==='casino')&&<>
        <rect x="35" y="91" width="51" height="18" rx="3" fill="#171b2b" stroke={accent} strokeWidth="2"/>
        <text x="60" y="103" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#fff1cb">{type==='club'?'CLUB':'CASINO'}</text>
        <path d="M40 116H82V139H40Z" fill="#416a7b" stroke="#d7e6df" strokeWidth="2"/>
      </>}
    </>}
    <path d="M12 151H98" stroke="#f0e2c5" strokeWidth="3" opacity=".9"/>
    {night && <path d="M31 117h5M88 117h5" stroke="#ffe39a" strokeWidth="4" strokeLinecap="round" filter="url(#nc-soft-glow)"/>}
    <text x="65" y="170" textAnchor="middle" className="nc-asset-label">{label}</text>
  </g>;
}
