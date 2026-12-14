import { useState } from 'react';
import { CityMap } from './App.jsx';
import ThreeCityPreview from './ThreeCityPreview.jsx';

const noAction = () => {};

export default function LandscapePreview() {
  const [selected, setSelected] = useState(null);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [renderer, setRenderer] = useState('three');

  return (
    <main className="app game-app landscape-preview-app">
      <section className="content-grid city-screen">
        <div className="city-panel map-full-panel">
          <div className="landscape-preview-badge" role="status">
            <strong>MAFIA FATHERS · GRAPHICS LAB</strong>
            <span>ISOLATED VISUAL TEST · NO LIVE GAME DATA</span>
          </div>
          <div className="panel-heading map-heading" style={{ position: 'relative', zIndex: 20, pointerEvents: 'auto' }}>
            <div>
              <p className="eyebrow">RENDERER COMPARISON</p>
              <h2>Little Italy District</h2>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className={renderer === 'three' ? 'gold-button' : 'muted-action'} onClick={() => setRenderer('three')}>THREE.JS 3D</button>
              <button type="button" className={renderer === 'svg' ? 'gold-button' : 'muted-action'} onClick={() => setRenderer('svg')}>CURRENT SVG</button>
            </div>
          </div>
          {renderer === 'three' ? (
            <ThreeCityPreview onSelect={setSelected} />
          ) : (
            <CityMap
              buildings={[]}
              selected={selected}
              onSelect={setSelected}
              plots={[]}
              selectedPlot={selectedPlot}
              onSelectPlot={setSelectedPlot}
              cityStructures={[]}
              residentialBuildings={[]}
              onSelectResidentialBuilding={noAction}
              adminMode={false}
              onSelectCityLot={noAction}
              onVisitCityBuilding={noAction}
              session={null}
              profile={{ username: 'PREVIEW' }}
            />
          )}
        </div>
      </section>
    </main>
  );
}
