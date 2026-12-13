import { useState } from 'react';
import { CityMap } from './App.jsx';

const noAction = () => {};

/** Visual-only map harness: no account, Supabase connection, or saved game data. */
export default function LandscapePreview() {
  const [selected, setSelected] = useState(null);
  const [selectedPlot, setSelectedPlot] = useState(null);

  return (
    <main className="app game-app landscape-preview-app">
      <section className="content-grid city-screen">
        <div className="city-panel map-full-panel">
          <div className="landscape-preview-badge" role="status">
            <strong>LANDSCAPE MAP TEST</strong>
            <span>VISUAL PREVIEW · NO GAME DATA</span>
          </div>
          <div className="panel-heading map-heading">
            <div>
              <p className="eyebrow">STANDALONE TEST BUILD</p>
              <h2>Little Italy District</h2>
            </div>
            <span className="district-tag">PAN · ZOOM · WALK</span>
          </div>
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
        </div>
      </section>
    </main>
  );
}
