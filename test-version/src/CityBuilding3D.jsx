const residentialPalettes = [
  { left: '#f2d9ad', right: '#bd815b', roof: '#b7473d', roofSide: '#873b37', trim: '#fff0d1', glass: '#7dc4d1', accent: '#e7a35c' },
  { left: '#f1e8d2', right: '#a99a82', roof: '#536d80', roofSide: '#354b60', trim: '#fff9e8', glass: '#68b6ca', accent: '#d6b66f' },
  { left: '#e7c8a5', right: '#a96f55', roof: '#c86b46', roofSide: '#8f493c', trim: '#ffead0', glass: '#7cb9c7', accent: '#dba460' },
  { left: '#dce8dc', right: '#718e87', roof: '#485d69', roofSide: '#2d4652', trim: '#f7f4df', glass: '#69afbd', accent: '#d2ae66' }
];

const buildingProfiles = {
  largeHome: { halfWidth: 32, depth: 18, floors: 6, height: 88, windows: 3, roof: 'flat', balconies: true },
  shop: { halfWidth: 30, depth: 17, floors: 2, height: 44, windows: 2, roof: 'flat', sign: 'MARKET' },
  gunshop: { halfWidth: 30, depth: 17, floors: 2, height: 44, windows: 2, roof: 'flat', sign: 'ARMS' },
  hospital: { halfWidth: 34, depth: 18, floors: 4, height: 66, windows: 3, roof: 'flat', sign: 'MEDICAL' },
  police: { halfWidth: 32, depth: 17, floors: 4, height: 62, windows: 3, roof: 'flat', sign: 'POLICE' },
  bank: { halfWidth: 33, depth: 18, floors: 4, height: 62, windows: 3, roof: 'flat', sign: 'BANK' },
  court: { halfWidth: 36, depth: 19, floors: 3, height: 56, windows: 3, roof: 'classical', sign: 'COURT' },
  townhall: { halfWidth: 38, depth: 20, floors: 3, height: 57, windows: 3, roof: 'civic', sign: 'CITY HALL' },
  realtor: { halfWidth: 30, depth: 17, floors: 6, height: 88, windows: 3, roof: 'flat', sign: 'REALTY' },
  tower: { halfWidth: 29, depth: 17, floors: 8, height: 120, windows: 3, roof: 'crown', sign: '' },
  factory: { halfWidth: 35, depth: 19, floors: 2, height: 46, windows: 3, roof: 'industrial', sign: 'WORKS' },
  taxi: { halfWidth: 30, depth: 17, floors: 3, height: 51, windows: 2, roof: 'flat', sign: 'TAXI' },
  club: { halfWidth: 30, depth: 17, floors: 3, height: 52, windows: 2, roof: 'flat', sign: 'CLUB' },
  casino: { halfWidth: 32, depth: 18, floors: 7, height: 104, windows: 3, roof: 'crown', sign: 'CASINO' }
};

const buildingPalettes = {
  shop: { left: '#f3d6a7', right: '#b97952', roof: '#65747a', roofSide: '#394951', trim: '#fff0d3', glass: '#6fbdc9', accent: '#ef9d3f' },
  gunshop: { left: '#c7c7ba', right: '#68747a', roof: '#404e58', roofSide: '#293943', trim: '#f3ead4', glass: '#70aeb8', accent: '#bd4243' },
  hospital: { left: '#edf2e8', right: '#a0bac0', roof: '#d8e9df', roofSide: '#7f9fa6', trim: '#ffffff', glass: '#62b8c4', accent: '#d94b48' },
  police: { left: '#e2e8e5', right: '#879ba6', roof: '#355574', roofSide: '#223c58', trim: '#f5f0df', glass: '#62abc0', accent: '#347cbb' },
  bank: { left: '#efdfbd', right: '#af844b', roof: '#315466', roofSide: '#203d50', trim: '#fff2cf', glass: '#70b9c5', accent: '#e5b443' },
  court: { left: '#f0e2c8', right: '#aa9677', roof: '#596571', roofSide: '#3b4852', trim: '#fff3d8', glass: '#6eafbf', accent: '#c6a363' },
  townhall: { left: '#f2e2c2', right: '#b98955', roof: '#536d80', roofSide: '#354e61', trim: '#fff2d1', glass: '#72bbc7', accent: '#e2b75b' },
  realtor: { left: '#bfd5d2', right: '#5b7d83', roof: '#365564', roofSide: '#233f4c', trim: '#eaf4e9', glass: '#82cad2', accent: '#d6a956' },
  tower: { left: '#97cbd0', right: '#376f80', roof: '#2d5266', roofSide: '#1e3b50', trim: '#ddf2eb', glass: '#9ce0e2', accent: '#edc76b' },
  factory: { left: '#c6c1ae', right: '#727b74', roof: '#5b6259', roofSide: '#3a4744', trim: '#eee0bf', glass: '#86c0c5', accent: '#df754e' },
  taxi: { left: '#f3e5c7', right: '#b69a61', roof: '#46686b', roofSide: '#2c4b50', trim: '#fff3d7', glass: '#79c4cd', accent: '#efbd38' },
  club: { left: '#77799b', right: '#3f4263', roof: '#282f4b', roofSide: '#1b2238', trim: '#e2def2', glass: '#a879bf', accent: '#ed5e9d' },
  casino: { left: '#f3dfb7', right: '#b9854c', roof: '#344f75', roofSide: '#203953', trim: '#fff2d1', glass: '#78c1ca', accent: '#e8bd4b' }
};

const polygon = points => `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

function IsometricCube({ cx, baseY, halfWidth, depth, height, front, side, top, stroke = '#35464a' }) {
  const left = { x: cx - halfWidth, y: baseY };
  const back = { x: cx, y: baseY - depth };
  const right = { x: cx + halfWidth, y: baseY };
  const frontPoint = { x: cx, y: baseY + depth };
  const lift = point => ({ x: point.x, y: point.y - height });
  const upperLeft = lift(left);
  const upperBack = lift(back);
  const upperRight = lift(right);
  const upperFront = lift(frontPoint);
  return <g className="isometric-roof-cube">
    <path d={polygon([left, frontPoint, upperFront, upperLeft])} fill={front} stroke={stroke} strokeWidth=".8" strokeLinejoin="round" />
    <path d={polygon([frontPoint, right, upperRight, upperFront])} fill={side} stroke={stroke} strokeWidth=".8" strokeLinejoin="round" />
    <path d={polygon([upperBack, upperRight, upperFront, upperLeft])} fill={top} stroke={stroke} strokeWidth=".8" strokeLinejoin="round" />
  </g>;
}

function smallTree(x, y, seed) {
  const leaf = seed % 2 ? '#4d9b4d' : '#62a84c';
  return <g className="isometric-lot-tree" transform={`translate(${x} ${y})`}>
    <ellipse cx="1" cy="7" rx="7" ry="3" fill="#27412c" opacity=".32" />
    <path d="M0 7V-2" stroke="#80583b" strokeWidth="2" />
    <circle cx="0" cy="-7" r="6.2" fill={leaf} stroke="#c2db8f" strokeWidth="1" />
    <circle cx="-3" cy="-10" r="3" fill="#86c85c" />
    <circle cx="3" cy="-7" r="2.2" fill="#a7d76a" />
  </g>;
}

function getProfile(type, seed) {
  const variant = Math.abs(seed) % 4;
  if (type === 'home') {
    const homeVariants = [
      { halfWidth: 22, depth: 13, floors: 1, height: 31, roof: 'gable' },
      { halfWidth: 24, depth: 14, floors: 2, height: 42, roof: 'gable' },
      { halfWidth: 24, depth: 14, floors: 2, height: 44, roof: 'flat' },
      { halfWidth: 25, depth: 14, floors: 3, height: 54, roof: 'flat' }
    ];
    return { ...homeVariants[variant], windows: 2, balconies: variant === 1, palette: residentialPalettes[variant] };
  }
  const profile = buildingProfiles[type] || buildingProfiles.shop;
  const palette = buildingPalettes[type] || residentialPalettes[variant];
  if (type === 'largeHome') {
    return { ...profile, floors: 6 + (variant % 2), height: 86 + (variant % 2) * 10, palette: residentialPalettes[variant] };
  }
  return { ...profile, palette };
}

function windowShape(x, y, width, height, slope) {
  return polygon([
    { x, y }, { x: x + width, y: y + slope },
    { x: x + width, y: y + slope + height }, { x, y: y + height }
  ]);
}

function facadeWindows({ cx, halfWidth, depth, baseY, height, floors, count, palette, seed, width = 6.3 }) {
  const floorHeight = height / floors;
  const windowHeight = Math.min(8.2, floorHeight * 0.54);
  const slope = width * depth / halfWidth;
  const windows = [];
  for (let row = 0; row < floors; row += 1) {
    for (let column = 0; column < count; column += 1) {
      const t = (column + 1) / (count + 1);
      const yOffset = row * floorHeight + (floorHeight - windowHeight) * 0.48;
      const leftX = cx - halfWidth + t * halfWidth - width / 2;
      const leftY = baseY - height + yOffset + depth * t;
      const rightX = cx + t * halfWidth - width / 2;
      const rightY = baseY - height + yOffset + depth * (1 - t);
      const leftLit = (seed + row * 3 + column) % 5 === 0;
      const rightLit = (seed + row * 2 + column + 1) % 6 === 0;
      windows.push(<g key={`window-${row}-${column}`}>
        <path className={`city-building-window${leftLit ? ' is-lit' : ''}`} d={windowShape(leftX, leftY, width, windowHeight, slope)} fill={palette.glass} stroke={palette.trim} strokeWidth="1.05" strokeLinejoin="round" />
        <path d={`M${(leftX + width * .2).toFixed(1)} ${(leftY + 1.1).toFixed(1)}L${(leftX + width * .2).toFixed(1)} ${(leftY + windowHeight - 1).toFixed(1)}`} stroke="#e8ffff" strokeWidth=".7" opacity=".66" />
        <path className={`city-building-window${rightLit ? ' is-lit' : ''}`} d={windowShape(rightX, rightY, width, windowHeight, -slope)} fill={palette.glass} stroke={palette.trim} strokeWidth="1.05" strokeLinejoin="round" />
        <path d={`M${(rightX + width * .2).toFixed(1)} ${(rightY + 1.1).toFixed(1)}L${(rightX + width * .2).toFixed(1)} ${(rightY + windowHeight - 1).toFixed(1)}`} stroke="#e8ffff" strokeWidth=".7" opacity=".55" />
      </g>);
    }
  }
  return windows;
}

function floorBands({ cx, halfWidth, depth, baseY, height, floors, trim }) {
  const bands = [];
  const floorHeight = height / floors;
  for (let row = 1; row < floors; row += 1) {
    const y = baseY - height + row * floorHeight;
    bands.push(<g key={`floor-band-${row}`} fill="none" stroke={trim} strokeWidth="1.1" opacity=".55">
      <path d={`M${cx - halfWidth + 1} ${y.toFixed(1)}L${cx - 1} ${(y + depth).toFixed(1)}`} />
      <path d={`M${cx + 1} ${(y + depth).toFixed(1)}L${cx + halfWidth - 1} ${y.toFixed(1)}`} />
    </g>);
  }
  return bands;
}

function residentialBalconies({ cx, halfWidth, depth, baseY, height, floors, seed, palette, enabled }) {
  if (!enabled || floors < 2) return null;
  const floorHeight = height / floors;
  return Array.from({ length: floors - 1 }, (_, index) => {
    if (index % 2 !== (seed % 2)) return null;
    const t = .72;
    const x = cx - halfWidth + t * halfWidth - 4;
    const y = baseY - height + index * floorHeight + floorHeight * .8 + depth * t;
    const width = 11;
    const slope = width * depth / halfWidth;
    return <g key={`balcony-${index}`} className="isometric-balcony">
      <path d={`M${x} ${y}L${x + width} ${y + slope}L${x + width + 1} ${y + slope + 3}L${x + 1} ${y + 3}Z`} fill="#d4ded2" stroke="#566a68" strokeWidth=".7" />
      <path d={`M${x + 1} ${y - 3}L${x + width} ${y + slope - 3}`} stroke={palette.trim} strokeWidth="1.2" />
      {[0, 1, 2, 3].map(post => {
        const px = x + 1 + post * 3;
        const py = y - 3 + post * (slope / 3);
        return <path key={`rail-${post}`} d={`M${px} ${py}v3.3`} stroke="#f1f0df" strokeWidth=".7" />;
      })}
    </g>;
  });
}

function emblemFor(type, cx, topY, palette) {
  if (type === 'hospital') return <g className="isometric-roof-emblem">
    <rect x={cx - 6} y={topY - 13} width="12" height="12" rx="2" fill="#f7f3e6" stroke="#9eaaa0" strokeWidth=".8" />
    <path d={`M${cx - 1.5} ${topY - 11}h3v3.5H${cx + 5}v3h-3.5V${topY - 1}h-3v-3.5H${cx - 5}v-3h3.5Z`} fill={palette.accent} />
  </g>;
  if (type === 'police') return <g className="isometric-roof-emblem">
    <path d={`M${cx} ${topY - 15}l2.4 4.7 5.2.8-3.8 3.7.9 5.2-4.7-2.5-4.7 2.5.9-5.2-3.8-3.7 5.2-.8Z`} fill="#f2d173" stroke="#715d38" strokeWidth=".7" />
  </g>;
  if (type === 'bank') return <g className="isometric-roof-emblem">
    <circle cx={cx} cy={topY - 6} r="6.2" fill="#e6b640" stroke="#fff0bb" strokeWidth="1" />
    <text x={cx} y={topY - 3.5} textAnchor="middle" fontSize="8" fontWeight="800" fill="#70491e">$</text>
  </g>;
  if (type === 'townhall') return <g className="isometric-roof-emblem">
    <path d={`M${cx} ${topY - 4}V${topY - 19}`} stroke="#7c6341" strokeWidth="1.4" />
    <path d={`M${cx + 1} ${topY - 18}l8 2.6-8 2.4Z`} fill="#d7473d" stroke="#f5dfac" strokeWidth=".6" />
  </g>;
  if (type === 'club') return <g className="isometric-roof-emblem">
    <text x={cx} y={topY - 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={palette.accent}>♫</text>
  </g>;
  return null;
}

export default function CityBuilding3D({ type, seed = 0 }) {
  if (!type || type === 'park' || type === 'green') return null;
  const profile = getProfile(type, seed);
  const palette = profile.palette;
  const cx = 65;
  const baseY = 135;
  const halfWidth = profile.halfWidth;
  const depth = profile.depth;
  const height = profile.height;
  const floors = profile.floors;
  const floorHeight = height / floors;
  const topY = baseY - height;
  const left = { x: cx - halfWidth, y: baseY };
  const back = { x: cx, y: baseY - depth };
  const right = { x: cx + halfWidth, y: baseY };
  const front = { x: cx, y: baseY + depth };
  const lift = point => ({ x: point.x, y: point.y - height });
  const upperLeft = lift(left);
  const upperBack = lift(back);
  const upperRight = lift(right);
  const upperFront = lift(front);
  const signWidth = Math.max(18, halfWidth * .82);
  const signX = cx - halfWidth + 3;
  const signY = baseY - Math.min(20, floorHeight * .9);
  const signSlope = signWidth * depth / halfWidth;
  const doorT = .74;
  const doorWidth = 7;
  const doorHeight = Math.min(14, floorHeight * .86);
  const doorX = cx - halfWidth + doorT * halfWidth - doorWidth / 2;
  const doorY = baseY + depth * doorT - doorHeight;
  const doorSlope = doorWidth * depth / halfWidth;
  const pitched = profile.roof === 'gable';
  const ridgeBack = { x: cx, y: topY - depth - 11 };
  const ridgeFront = { x: cx, y: topY + depth - 11 };
  const walls = facadeWindows({ cx, halfWidth, depth, baseY, height, floors, count: profile.windows || 3, palette, seed, width: type === 'home' ? 6.5 : 6.2 });
  const bands = floorBands({ cx, halfWidth, depth, baseY, height, floors, trim: palette.trim });
  const balconies = residentialBalconies({ cx, halfWidth, depth, baseY, height, floors, seed, palette, enabled: profile.balconies || type === 'largeHome' });
  const roofSign = emblemFor(type, cx, topY, palette);

  return <g className={`city-building-isometric city-building-${type}`} aria-hidden="true" pointerEvents="none">
    <ellipse cx="65" cy="160" rx="48" ry="8" fill="#1b2a20" opacity=".34" />

    {/* Raised garden parcel: light top, sunlit front-left wall and darker right wall. */}
    <path d="M4 142L65 175V182L4 149Z" fill="#987f5b" stroke="#e9d7ae" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M65 175L126 142V149L65 182Z" fill="#6d674f" stroke="#4d5142" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M4 142L65 109L126 142L65 175Z" fill="#86b85d" stroke="#d9e7aa" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M10 142L65 112L120 142L65 172Z" fill="none" stroke="#f2e3bc" strokeWidth="1.5" opacity=".9" />
    <path d="M56 151L65 146L74 151L65 157Z" fill="#d9c9a6" stroke="#f7edcf" strokeWidth=".8" />

    {/* Two separate wall planes give each structure a readable isometric volume. */}
    <path d={polygon([left, front, upperFront, upperLeft])} fill={palette.left} stroke="#465654" strokeWidth="1.3" strokeLinejoin="round" />
    <path d={polygon([front, right, upperRight, upperFront])} fill={palette.right} stroke="#35484c" strokeWidth="1.3" strokeLinejoin="round" />
    {pitched && <path d={polygon([upperLeft, ridgeFront, upperFront])} fill={palette.left} stroke="#465654" strokeWidth="1" strokeLinejoin="round" />}
    {bands}
    {walls}

    {/* Main doorway and shallow entry stoop. */}
    <path d={windowShape(doorX, doorY, doorWidth, doorHeight, doorSlope)} fill="#59483b" stroke={palette.trim} strokeWidth="1.1" strokeLinejoin="round" />
    <path d={windowShape(doorX + 1.2, doorY + 2, doorWidth - 2.4, Math.max(4, doorHeight - 2.5), doorSlope * .65)} fill={palette.accent} opacity=".72" />
    <circle cx={doorX + doorWidth - 1.2} cy={doorY + doorHeight * .65} r=".7" fill="#fff0bd" />
    <path d={`M${cx - 5} ${baseY + depth}L${cx} ${baseY + depth + 8}L${cx + 5} ${baseY + depth}Z`} fill="#d7c49b" stroke="#fff0d2" strokeWidth=".8" />

    {/* Raised window bays and balconies. */}
    {balconies}

    {/* Deep roof slab and distinctive profile-specific skyline. */}
    {pitched ? <g className="isometric-pitched-roof">
      <path d={polygon([upperLeft, ridgeBack, ridgeFront, upperFront])} fill={palette.roof} stroke={palette.trim} strokeWidth="1.2" strokeLinejoin="round" />
      <path d={polygon([ridgeBack, upperRight, upperFront, ridgeFront])} fill={palette.roofSide || palette.roof} stroke="#4a5050" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={`M${ridgeBack.x} ${ridgeBack.y}L${ridgeFront.x} ${ridgeFront.y}`} stroke="#f1d8aa" strokeWidth="1.4" />
      <path d={`M${cx - halfWidth + 5} ${topY + 2}L${cx} ${ridgeFront.y + 2}L${cx + halfWidth - 5} ${topY + depth + 2}`} fill="none" stroke="#fff0d4" strokeWidth=".8" opacity=".75" />
    </g> : <g className="isometric-flat-roof">
      <path d={polygon([upperBack, upperRight, upperFront, upperLeft])} fill={palette.roof} stroke={palette.trim} strokeWidth="1.3" strokeLinejoin="round" />
      <path d={`M${upperBack.x} ${upperBack.y + 2}L${upperLeft.x + 4} ${upperLeft.y + 1}L${upperFront.x - 3} ${upperFront.y - 2}`} fill="none" stroke="#ffffff" strokeWidth="1" opacity=".7" />
      <path d={`M${upperFront.x} ${upperFront.y - 1}L${upperRight.x - 2} ${upperRight.y + 1}`} fill="none" stroke="#203f4e" strokeWidth="1" opacity=".65" />
      {profile.roof !== 'classical' && profile.roof !== 'civic' && <IsometricCube cx={cx + halfWidth * .23} baseY={topY + 1} halfWidth={type === 'tower' ? 7 : 5} depth={type === 'tower' ? 4 : 3.5} height={type === 'tower' ? 8 : 5} front="#9eaaa0" side="#667d80" top="#d7e1d2" />}
      {profile.roof === 'civic' && <g className="isometric-civic-dome">
        <path d={`M${cx - 10} ${topY}Q${cx - 9} ${topY - 17} ${cx} ${topY - 20}Q${cx + 9} ${topY - 17} ${cx + 10} ${topY}Z`} fill="#83aeb2" stroke="#435f68" strokeWidth="1.4" />
        <path d={`M${cx - 6} ${topY - 4}Q${cx} ${topY - 16} ${cx + 6} ${topY - 4}`} fill="none" stroke="#d6eee4" strokeWidth="1.2" />
        <ellipse cx={cx} cy={topY} rx="11" ry="3.2" fill="#d6c292" stroke="#786443" strokeWidth=".8" />
      </g>}
      {profile.roof === 'classical' && <g className="isometric-court-pediment">
        <path d={`M${cx - 20} ${topY + 1}L${cx} ${topY - 12}L${cx + 20} ${topY + 1}Z`} fill="#d9c49b" stroke="#8e7b5e" strokeWidth="1.2" />
        <path d={`M${cx - 12} ${topY - 1}L${cx} ${topY - 9}L${cx + 12} ${topY - 1}`} fill="none" stroke="#f8edcf" strokeWidth="1.1" />
      </g>}
      {profile.roof === 'industrial' && <g className="isometric-industrial-roof">
        {[0, 1, 2].map(index => <path key={`sawtooth-${index}`} d={`M${cx - 19 + index * 13} ${topY + 4}L${cx - 13 + index * 13} ${topY - 4}L${cx - 5 + index * 13} ${topY + 1}`} fill="none" stroke="#e9d9b5" strokeWidth="1.5" />)}
        <IsometricCube cx={cx - 16} baseY={topY + 2} halfWidth={3.5} depth={3} height={13} front="#9a5946" side="#6e4239" top="#d4865e" />
        <IsometricCube cx={cx + 16} baseY={topY + 2} halfWidth={3.5} depth={3} height={10} front="#8f6048" side="#654637" top="#d29663" />
      </g>}
      {profile.roof === 'crown' && <g className="isometric-roof-crown">
        <path d={`M${cx - 12} ${topY - 1}L${cx - 8} ${topY - 9}H${cx + 8}L${cx + 12} ${topY - 1}Z`} fill={palette.accent} stroke="#705739" strokeWidth="1" />
        <path d={`M${cx} ${topY - 9}V${topY - 20}`} stroke="#e5d5ae" strokeWidth="1.5" />
        <circle cx={cx} cy={topY - 21} r="2" fill="#ffe38b" stroke="#9d763e" strokeWidth=".7" />
      </g>}
    </g>}

    {/* Public-building emblems and rooftop markers make civic uses readable at map zoom. */}
    {roofSign}
    {profile.sign && <g className="isometric-facade-sign">
      <path d={`M${signX} ${signY}L${signX + signWidth} ${signY + signSlope}L${signX + signWidth} ${signY + signSlope + 6}L${signX} ${signY + 6}Z`} fill={palette.accent} stroke={palette.trim} strokeWidth=".8" strokeLinejoin="round" />
      <text x={signX + signWidth * .52} y={signY + signSlope * .48 + 4.5} textAnchor="middle" fontFamily="Arial,sans-serif" fontSize={profile.sign.length > 6 ? '4.1' : '5'} fontWeight="800" letterSpacing=".2" fill="#fff7db" stroke="#553c29" strokeWidth=".35" paintOrder="stroke">{profile.sign}</text>
    </g>}

    {/* Small garden details sit in the foreground of the raised parcel. */}
    {smallTree(13 + (seed % 3), 151, seed)}
    {smallTree(116 - (seed % 4), 151, seed + 1)}
    <path d="M61 157L65 160L69 157" fill="none" stroke="#fff0cb" strokeWidth="1" opacity=".8" />
  </g>;
}
