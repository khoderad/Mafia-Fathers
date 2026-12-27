import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GameAudio from './GameAudio.jsx';
import { addIslandAndOcean } from './world/terrain.js';
import { addMountainAndMine } from './world/mountainMine.js';
import { addOilTanker } from './world/tanker.js';
import { addCityDistrict } from './world/buildings.js';
import { addTrafficSystem } from './world/traffic.js';
import { applyNightMode, createCityLights, isTehranNight } from './world/lighting.js';
import { createCityEnvironment, createCityTextureLibrary, createSkyDome } from './world/materials.js';

export default function ThreeCityPreview({
  onSelect,
  onReady,
  themeMode = 'auto',
  silent = false,
  showCompass = true,
}) {
  const hostRef = useRef(null);
  const compassNeedleRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const [isNight, setIsNight] = useState(() => isTehranNight(themeMode));
  const [contextLost, setContextLost] = useState(false);
  const nightRef = useRef(isNight);

  useEffect(() => {
    const updateTheme = () => setIsNight(isTehranNight(themeMode));
    updateTheme();
    if (themeMode !== 'auto') return undefined;
    const timer = window.setInterval(updateTheme, 60000);
    return () => window.clearInterval(timer);
  }, [themeMode]);

  useEffect(() => {
    nightRef.current = isNight;
  }, [isNight]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const isMobile = typeof window !== 'undefined' && (
      window.matchMedia?.('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(nightRef.current ? '#0f1d36' : '#a9d0dc');
    scene.fog = new THREE.Fog(nightRef.current ? '#0f1d36' : '#a9d0dc', 148, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(host.clientWidth || 800, host.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    const handleContextLost = (event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    const camera = new THREE.OrthographicCamera(-55, 55, 55, -55, 0.1, 600);
    camera.position.set(72, 88, 92);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.touches.ONE = THREE.TOUCH.PAN;
    controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
    controls.minPolarAngle = Math.PI / 5.2;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minZoom = 0.78;
    controls.maxZoom = 2.3;
    controls.zoomSpeed = 0.8;
    controls.rotateSpeed = 0.55;
    controls.panSpeed = 0.7;
    controls.screenSpacePanning = true;
    controls.update();

    const textures = createCityTextureLibrary(isMobile);
    const environments = {
      day: createCityEnvironment(renderer, false),
      night: createCityEnvironment(renderer, true),
    };
    const skyDome = createSkyDome(nightRef.current);
    scene.add(skyDome.mesh);

    // Subtle high-altitude edge clouds (kept light so water stays crystal clear).
    const cloudMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      map: textures.cloudMap,
      transparent: true,
      opacity: nightRef.current ? 0.04 : 0.09,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    cloudMat.name = 'mf-cloud-puff';
    const cloudGeo = new THREE.PlaneGeometry(1, 1);
    const clouds = [];
    for (let i = 0; i < 6; i += 1) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      const scale = 22 + (i % 3) * 10;
      puff.scale.set(scale * 1.6, scale * 0.85, 1);
      puff.rotation.x = -Math.PI / 2;
      puff.position.set(-105 + i * 42, 48 + (i % 2) * 8, i % 2 === 0 ? -96 : 82);
      puff.userData.speed = 0.55 + (i % 3) * 0.25;
      scene.add(puff);
      clouds.push(puff);
    }

    const lights = createCityLights(scene, isMobile);
    const terrain = addIslandAndOcean(scene, textures, nightRef.current);
    const mine = addMountainAndMine(scene, terrain.landMaterial, textures);
    const tanker = addOilTanker(scene, nightRef.current, textures);
    const city = addCityDistrict(scene, nightRef.current, textures);
    const traffic = addTrafficSystem(scene, terrain.innerIslandPoints, textures);

    renderer.domElement.dataset.trafficVehicles = String(traffic.vehicleCount);
    renderer.domElement.dataset.trafficSignals = String(traffic.signalCount);
    renderer.domElement.setAttribute('data-traffic-moving', 'pending');

    // Selection glow ring.
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart = null;
    let selectedIndex = null;
    let selectedResidential = null;

    const selectionGlow = new THREE.Group();
    const selectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.075, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#38e8f4', transparent: true, opacity: 0.95 })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionGlow.add(selectionRing);
    const selectionCore = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({
        color: '#26dbe9',
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
      })
    );
    selectionCore.rotation.x = -Math.PI / 2;
    selectionCore.position.y = 0.015;
    selectionGlow.add(selectionCore);
    selectionGlow.visible = false;
    scene.add(selectionGlow);

    const clearSelection = () => {
      if (selectedIndex !== null && selectedIndex >= 0 && selectedIndex < city.buildingColors.length) {
        city.buildings.setColorAt(selectedIndex, city.buildingColors[selectedIndex]);
        city.buildings.instanceColor.needsUpdate = true;
      }
      if (selectedResidential) {
        selectedResidential.material.emissive?.set('#000000');
        selectedResidential.material.emissiveIntensity = 0;
      }
      const hadSelection = selectedIndex !== null;
      selectedIndex = null;
      selectedResidential = null;
      selectionGlow.visible = false;
      onSelectRef.current?.(null);
      if (hadSelection) window.dispatchEvent(new CustomEvent('mf-building-deselect'));
    };

    const handleExternalClear = () => clearSelection();
    window.addEventListener('mf-building-clear', handleExternalClear);

    // Smooth camera focus state (used by City Directory navigation).
    let focusAnim = null;
    let pulseUntil = 0;

    const cancelFocusAnim = () => {
      focusAnim = null;
    };
    controls.addEventListener('start', cancelFocusAnim);

    const applyBuildingSelection = (targetIndex, { emitEvents = true } = {}) => {
      if (targetIndex === undefined || targetIndex === null || targetIndex < 0 || targetIndex >= city.buildingSpecs.length) {
        return null;
      }
      clearSelection();
      selectedIndex = targetIndex;
      const spec = city.buildingSpecs[selectedIndex];
      const lot = spec?.lot;
      const isResidential = spec?.type === 'home' || spec?.type === 'largeHome' || spec?.type === 'skylineHome';

      if (isResidential) {
        const resMesh = city.residentialMeshes.find((m) => m.userData?.buildingIndex === selectedIndex);
        if (resMesh) {
          selectedResidential = resMesh;
          if (resMesh.material?.emissive) {
            resMesh.material.emissive.set('#167f91');
            resMesh.material.emissiveIntensity = 0.28;
          }
        }
      } else {
        city.buildings.setColorAt(selectedIndex, new THREE.Color('#63eaf2'));
        city.buildings.instanceColor.needsUpdate = true;
      }

      const width = spec?.width ?? 5;
      const depth = spec?.depth ?? 5;
      selectionGlow.position.set(lot?.x ?? 0, 0.82, lot?.z ?? 0);
      selectionRing.scale.set(Math.max(width, depth) * 0.72, Math.max(width, depth) * 0.72, 1);
      selectionCore.scale.set(Math.max(width, depth) * 0.65, Math.max(width, depth) * 0.65, 1);
      selectionGlow.visible = true;

      const detail = {
        index: selectedIndex + 1,
        lotIndex: lot?.index ?? null,
        type: spec?.type ?? 'building',
        x: lot?.x ?? 0,
        z: lot?.z ?? 0,
      };
      if (emitEvents) {
        onSelectRef.current?.(detail);
        window.dispatchEvent(
          new CustomEvent('mf-building-select', { detail: { ...detail, isNight: nightRef.current } })
        );
      }
      return detail;
    };

    const handleDirectoryFocus = (event) => {
      const req = event?.detail || {};
      const hasLot = req.lotIndex !== null && req.lotIndex !== undefined && Number.isFinite(Number(req.lotIndex));
      let matchedIndex = -1;
      if (hasLot) {
        matchedIndex = city.buildingSpecs.findIndex((s) => Number(s?.lot?.index) === Number(req.lotIndex));
      }
      if (matchedIndex < 0 && Number.isFinite(Number(req.index))) {
        const candidate = Number(req.index) - 1;
        if (candidate >= 0 && candidate < city.buildingSpecs.length) matchedIndex = candidate;
      }

      const spec = matchedIndex >= 0 ? city.buildingSpecs[matchedIndex] : null;
      const targetX = spec?.lot?.x ?? Number(req.x);
      const targetZ = spec?.lot?.z ?? Number(req.z);
      if (!Number.isFinite(targetX) || !Number.isFinite(targetZ)) return;

      const endTarget = new THREE.Vector3(targetX, 0, targetZ);
      const offset = camera.position.clone().sub(controls.target);
      const endPos = endTarget.clone().add(offset);
      const targetZoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, Math.max(camera.zoom, 1.55)));

      focusAnim = {
        startTime: performance.now(),
        duration: 820,
        startTarget: controls.target.clone(),
        endTarget,
        startPos: camera.position.clone(),
        endPos,
        startZoom: camera.zoom,
        endZoom: targetZoom,
        matchedIndex,
        requestDetail: req,
      };

      // Temporary subtle beacon highlight even for non-building landmarks like parks
      if (matchedIndex < 0) {
        clearSelection();
        selectionGlow.position.set(targetX, 0.82, targetZ);
        selectionRing.scale.set(4.5, 4.5, 1);
        selectionCore.scale.set(4.0, 4.0, 1);
        selectionGlow.visible = true;
      } else {
        applyBuildingSelection(matchedIndex, { emitEvents: false });
      }
      pulseUntil = performance.now() + 3400;
    };
    window.addEventListener('mf-directory-focus-building', handleDirectoryFocus);

    const handlePointerDown = (event) => {
      cancelFocusAnim();
      pointerStart = {
        x: event.clientX,
        y: event.clientY,
        cameraPosition: camera.position.clone(),
        controlsTarget: controls.target.clone(),
      };
    };

    const handlePointerUp = (event) => {
      // 10px tolerance handles finger wobble on mobile touch screens.
      if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 10) {
        pointerStart = null;
        return;
      }
      camera.position.copy(pointerStart.cameraPosition);
      controls.target.copy(pointerStart.controlsTarget);
      controls.update();
      pointerStart = null;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const buildingHit = raycaster.intersectObject(city.buildings, false)[0];
      const residentialHit = raycaster.intersectObjects(city.residentialMeshes, false)[0];
      const hit =
        residentialHit && (!buildingHit || residentialHit.distance < buildingHit.distance)
          ? residentialHit
          : buildingHit;

      if (!hit) {
        clearSelection();
        return;
      }

      clearSelection();
      selectedIndex = hit.object.userData.buildingIndex ?? hit.instanceId;
      if (selectedIndex === undefined || selectedIndex === null) {
        clearSelection();
        return;
      }
      const spec = city.buildingSpecs[selectedIndex];
      const lot = spec?.lot;
      if (hit.object === city.buildings) {
        city.buildings.setColorAt(hit.instanceId, new THREE.Color('#63eaf2'));
        city.buildings.instanceColor.needsUpdate = true;
      } else {
        selectedResidential = hit.object;
        if (hit.object.material.emissive) {
          hit.object.material.emissive.set('#167f91');
          hit.object.material.emissiveIntensity = 0.28;
        }
      }

      const width = spec?.width ?? 5;
      const depth = spec?.depth ?? 5;
      selectionGlow.position.set(lot?.x ?? hit.point.x, 0.82, lot?.z ?? hit.point.z);
      selectionRing.scale.set(Math.max(width, depth) * 0.72, Math.max(width, depth) * 0.72, 1);
      selectionCore.scale.set(Math.max(width, depth) * 0.65, Math.max(width, depth) * 0.65, 1);
      selectionGlow.visible = true;

      const detail = {
        index: selectedIndex + 1,
        lotIndex: lot?.index ?? null,
        type: spec?.type ?? 'building',
        x: lot?.x ?? hit.point.x,
        z: lot?.z ?? hit.point.z,
      };
      onSelectRef.current?.(detail);
      window.dispatchEvent(
        new CustomEvent('mf-building-select', { detail: { ...detail, isNight: nightRef.current } })
      );
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      const aspect = width / height;
      const frustumHeight = 100;
      camera.left = (-frustumHeight * aspect) / 2;
      camera.right = (frustumHeight * aspect) / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(host);
    window.addEventListener('resize', resize);

    applyNightMode(scene, renderer, lights, terrain.oceanMaterial, nightRef.current, skyDome.material, environments);
    let lastNightApplied = nightRef.current;

    let frame = 0;
    let isHidden = document.hidden;
    let lastTelemetryTime = -1;
    let markedMoving = false;
    const clock = new THREE.Clock();

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden) clock.getDelta(); // prevent huge jump when tab resumes
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      if (isHidden) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (lastNightApplied !== nightRef.current) {
        applyNightMode(scene, renderer, lights, terrain.oceanMaterial, nightRef.current, skyDome.material, environments);
        lastNightApplied = nightRef.current;
      }

      tanker.updateTanker(elapsed);
      mine.updateMineCarts(delta);
      const stats = traffic.updateTraffic(delta, elapsed, nightRef.current);
      terrain.updateShoreWaves(elapsed);

      for (let i = 0; i < clouds.length; i += 1) {
        const puff = clouds[i];
        puff.position.x += puff.userData.speed * delta;
        if (puff.position.x > 135) puff.position.x = -135;
      }

      if (!markedMoving && traffic.vehicleCount > 0 && elapsed > 0.05) {
        renderer.domElement.setAttribute('data-traffic-moving', 'true');
        markedMoving = true;
      }
      // Throttle telemetry attributes to ~4Hz instead of mutating DOM every frame.
      if (elapsed - lastTelemetryTime >= 0.25) {
        renderer.domElement.setAttribute('data-traffic-stopped', String(stats.stoppedCount));
        renderer.domElement.setAttribute('data-traffic-progress', stats.totalProgress.toFixed(5));
        renderer.domElement.setAttribute('data-signal-phase', stats.primaryPhase);
        lastTelemetryTime = elapsed;
      }

      if (focusAnim) {
        const nowMs = performance.now();
        const rawT = Math.min(1, Math.max(0, (nowMs - focusAnim.startTime) / focusAnim.duration));
        // Cubic ease-out for silky architectural glide
        const t = 1 - Math.pow(1 - rawT, 3);
        controls.target.lerpVectors(focusAnim.startTarget, focusAnim.endTarget, t);
        camera.position.lerpVectors(focusAnim.startPos, focusAnim.endPos, t);
        camera.zoom = focusAnim.startZoom + (focusAnim.endZoom - focusAnim.startZoom) * t;
        camera.updateProjectionMatrix();
        if (rawT >= 1) {
          const completed = focusAnim;
          focusAnim = null;
          if (completed.matchedIndex >= 0) {
            const detail = applyBuildingSelection(completed.matchedIndex, { emitEvents: true });
            if (detail) {
              window.dispatchEvent(new CustomEvent('mf-directory-arrived', {
                detail: { ...detail, openPanel: completed.requestDetail?.openPanel !== false },
              }));
            }
          }
        }
      }

      controls.update();
      if (compassNeedleRef.current) {
        const heading = (-controls.getAzimuthalAngle() * 180) / Math.PI;
        compassNeedleRef.current.style.transform = `rotate(${heading}deg)`;
      }
      if (selectionGlow.visible) {
        const boosting = performance.now() < pulseUntil;
        selectionRing.material.opacity = boosting
          ? 0.65 + Math.abs(Math.sin(elapsed * 7)) * 0.35
          : 0.78 + Math.sin(elapsed * 4) * 0.17;
      }

      renderer.render(scene, camera);
      if (!renderer.domElement.dataset.firstFrameRendered) {
        renderer.domElement.dataset.firstFrameRendered = 'true';
        onReadyRef.current?.();
      }
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', handleVisibility);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('mf-building-clear', handleExternalClear);
      window.removeEventListener('mf-directory-focus-building', handleDirectoryFocus);
      controls.removeEventListener('start', cancelFocusAnim);
      controls.dispose();

      // Dispose deduplicated geometries, materials, textures, and PMREM envmaps.
      const geometries = new Set();
      const materials = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          const list = Array.isArray(object.material) ? object.material : [object.material];
          list.forEach((m) => materials.add(m));
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.dispose();
      environments.day.dispose();
      environments.night.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: isNight ? '#101b31' : '#8eb6bd',
      }}
    >
      <div
        ref={hostRef}
        aria-label="Interactive Three.js isometric city map"
        style={{ position: 'absolute', inset: 0 }}
      />
      {contextLost && (
        <div
          role="alert"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(10, 18, 28, 0.88)',
            color: '#f5f0e6',
            fontWeight: 700,
            textAlign: 'center',
            padding: 24,
          }}
        >
          در حال بازیابی موتور گرافیکی سه‌بعدی… / Restoring 3D graphics context…
        </div>
      )}
      {showCompass && (
        <div
          aria-label="قطب‌نما"
          title="جهت شمال؛ ساحل در سمت شمال نقشه است"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            zIndex: 9,
            width: 46,
            height: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            color: '#fff4d6',
            fontFamily: 'inherit',
          }}
        >
          <div
            style={{
              width: 50,
              height: 46,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              transform: 'rotate(90deg)',
              transformOrigin: 'center',
            }}
          >
            <span style={{ fontSize: 7, fontWeight: 900, letterSpacing: 1.1, lineHeight: 1, textShadow: '0 1px 3px #0008' }}>
              N
            </span>
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.45)',
                background: 'rgba(8,20,32,0.32)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                boxShadow: 'inset 0 1px 4px #0005',
              }}
            >
              <div
                ref={compassNeedleRef}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 2,
                    width: 0,
                    height: 0,
                    borderLeft: '4px solid transparent',
                    borderRight: '4px solid transparent',
                    borderBottom: '9px solid #ff665f',
                    filter: 'drop-shadow(0 1px 2px #0008)',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    width: 0,
                    height: 0,
                    borderLeft: '4px solid transparent',
                    borderRight: '4px solid transparent',
                    borderTop: '9px solid #f4e8c9',
                    filter: 'drop-shadow(0 1px 2px #0008)',
                  }}
                />
                <div
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: '#fff5dc',
                    border: '1px solid #253548',
                    zIndex: 1,
                  }}
                />
              </div>
            </div>
            <span style={{ fontSize: 6, fontWeight: 800, letterSpacing: 0.9, lineHeight: 1, opacity: 0.88 }}>
              S
            </span>
          </div>
        </div>
      )}
      {!silent && <GameAudio isNight={isNight} />}
    </section>
  );
}
