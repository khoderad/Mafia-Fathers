import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GameAudio from './GameAudio.jsx';
import { applyNightMode, createCityLights, isTehranNight } from './world/lighting.js';
import { createCityEnvironment, createCityTextureLibrary, createSkyDome } from './world/materials.js';
import { createIslandTexturePack } from './maps/island/islandTextures.js';
import { createLotAllocator } from './maps/island/islandLayout.js';
import { addIslandEnvironment } from './maps/island/buildEnvironment.js';
import { addIslandTransport } from './maps/island/buildTransport.js';
import { addIslandCityCore } from './maps/island/buildCityCore.js';
import { addIslandDistricts } from './maps/island/buildDistricts.js';
import { addIslandFoliage } from './maps/island/buildFoliage.js';

export default function SmartIslandPreview({
  onSelect,
  themeMode = 'auto',
  silent = false,
  showCompass = true,
}) {
  const hostRef = useRef(null);
  const compassNeedleRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const [isNight, setIsNight] = useState(() => isTehranNight(themeMode));
  const [contextLost, setContextLost] = useState(false);
  const nightRef = useRef(isNight);
  const renderTriggerRef = useRef(null);

  useEffect(() => {
    const updateTheme = () => setIsNight(isTehranNight(themeMode));
    updateTheme();
    if (themeMode !== 'auto') return undefined;
    const timer = window.setInterval(updateTheme, 60000);
    return () => window.clearInterval(timer);
  }, [themeMode]);

  useEffect(() => {
    nightRef.current = isNight;
    renderTriggerRef.current?.();
  }, [isNight]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const isMobile = typeof window !== 'undefined' && (
      window.matchMedia?.('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(nightRef.current ? '#0f1d36' : '#a9d0dc');
    scene.fog = new THREE.Fog(nightRef.current ? '#0f1d36' : '#a9d0dc', 230, 520);

    const isStaticQA = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('static') === '1';

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: isStaticQA,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const debugExt = gl.getExtension?.('WEBGL_debug_renderer_info');
    const rendererInfo = debugExt
      ? gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    const isSoftwareGL = /swiftshader|llvmpipe|softpipe|mesa/i.test(String(rendererInfo || ''));
    renderer.setPixelRatio(
      isSoftwareGL ? 1.0 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = nightRef.current ? 1.02 : 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(host.clientWidth || 800, host.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    const handleContextLost = (e) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    // Panoramic architectural perspective framing matching reference aerial composition:
    // Elevated South view overlooking Town Hall, Burj Khalifa, N/NE skyscrapers, NW peaks, SW villas, SE port, and E boardwalk.
    const width0 = Math.max(1, host.clientWidth);
    const height0 = Math.max(1, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(35, width0 / height0, 1.5, 920);
    camera.position.set(10, 122, 172);
    camera.lookAt(2, 2, -2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(2, 2, -2);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.touches.ONE = THREE.TOUCH.PAN;
    controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
    controls.screenSpacePanning = false;
    controls.minPolarAngle = Math.PI / 6.2;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.minDistance = 32;
    controls.maxDistance = 275;
    controls.zoomSpeed = 0.85;
    controls.rotateSpeed = 0.58;
    controls.panSpeed = 0.82;
    controls.update();

    const textures = createCityTextureLibrary(isMobile);
    const islandTex = createIslandTexturePack(isMobile);
    const environments = {
      day: createCityEnvironment(renderer, false),
      night: createCityEnvironment(renderer, true),
    };

    const skyDome = createSkyDome(nightRef.current);
    skyDome.mesh.scale.setScalar(1.6);
    scene.add(skyDome.mesh);

    const lights = createCityLights(scene, isMobile || isSoftwareGL);
    lights.sun.shadow.camera.left = -108;
    lights.sun.shadow.camera.right = 108;
    lights.sun.shadow.camera.top = 100;
    lights.sun.shadow.camera.bottom = -100;
    lights.sun.shadow.camera.far = 340;
    lights.sun.shadow.camera.updateProjectionMatrix();

    const allocator = createLotAllocator();
    const registry = { specs: [], pickables: [] };

    const envSys = addIslandEnvironment(scene, textures, islandTex, nightRef.current);
    const transportSys = addIslandTransport(scene, textures, islandTex, nightRef.current);
    const coreSys = addIslandCityCore(scene, textures, islandTex, allocator, registry, nightRef.current);
    const districtSys = addIslandDistricts(scene, textures, islandTex, allocator, registry, nightRef.current);
    addIslandFoliage(scene);

    renderer.domElement.dataset.islandMap = 'true';
    renderer.domElement.dataset.trafficVehicles = String(transportSys.vehicleCount);

    // Selection glow ring + floating center diamond beacon
    const selectionGlow = new THREE.Group();
    const selectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.065, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#38e8f4', transparent: true, opacity: 0.95 })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionGlow.add(selectionRing);
    const selectionCore = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({
        color: '#26dbe9',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    );
    selectionCore.rotation.x = -Math.PI / 2;
    selectionCore.position.y = 0.02;
    selectionGlow.add(selectionCore);
    const beaconDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({
        color: '#52f0ff',
        emissive: '#1bd6ff',
        emissiveIntensity: 2.2,
        roughness: 0.15,
      })
    );
    selectionGlow.add(beaconDiamond);
    selectionGlow.visible = false;
    scene.add(selectionGlow);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart = null;
    let selectedSpecIdx = null;
    let focusAnim = null;
    let pulseUntil = 0;

    const cancelFocusAnim = () => {
      focusAnim = null;
    };
    controls.addEventListener('start', cancelFocusAnim);

    const clearSelection = () => {
      const had = selectedSpecIdx !== null;
      selectedSpecIdx = null;
      selectionGlow.visible = false;
      onSelectRef.current?.(null);
      if (had) window.dispatchEvent(new CustomEvent('mf-building-deselect'));
    };

    const handleExternalClear = () => clearSelection();
    window.addEventListener('mf-building-clear', handleExternalClear);

    const applySpecSelection = (specIdx, { emitEvents = true } = {}) => {
      if (specIdx === null || specIdx === undefined || specIdx < 0 || specIdx >= registry.specs.length) {
        clearSelection();
        return null;
      }
      selectedSpecIdx = specIdx;
      const spec = registry.specs[specIdx];
      const rad = Math.max(spec.width || 6, spec.depth || 6) * 0.65;
      selectionGlow.position.set(spec.x, (spec.y ?? 0) + 0.25, spec.z);
      selectionRing.scale.set(rad, rad, 1);
      selectionCore.scale.set(rad * 0.92, rad * 0.92, 1);
      beaconDiamond.position.set(0, (spec.height || 8) + 2.6, 0);
      selectionGlow.visible = true;

      const detail = {
        index: specIdx + 1,
        lotIndex: spec.lotIndex ?? null,
        type: spec.type,
        name: spec.name,
        x: spec.x,
        z: spec.z,
      };
      if (emitEvents) {
        onSelectRef.current?.(detail);
        window.dispatchEvent(
          new CustomEvent('mf-building-select', { detail: { ...detail, isNight: nightRef.current } })
        );
      }
      renderTriggerRef.current?.();
      return detail;
    };

    const handleDirectoryFocus = (event) => {
      const req = event?.detail || {};
      const hasLot = req.lotIndex !== null && req.lotIndex !== undefined && Number.isFinite(Number(req.lotIndex));
      let matchedIdx = -1;
      if (hasLot) {
        matchedIdx = registry.specs.findIndex((s) => Number(s.lotIndex) === Number(req.lotIndex));
      }
      if (matchedIdx < 0 && req.type) {
        matchedIdx = registry.specs.findIndex((s) => s.type === req.type);
      }
      if (matchedIdx < 0) matchedIdx = 0;

      const spec = registry.specs[matchedIdx];
      const endTarget = new THREE.Vector3(spec.x, (spec.y || 0) + 2.5, spec.z);
      const curOffset = camera.position.clone().sub(controls.target);
      if (curOffset.length() > 82) curOffset.setLength(72);
      const endPos = endTarget.clone().add(curOffset);

      focusAnim = {
        startTime: performance.now(),
        duration: 820,
        startTarget: controls.target.clone(),
        endTarget,
        startPos: camera.position.clone(),
        endPos,
        matchedIdx,
        requestDetail: req,
      };
      applySpecSelection(matchedIdx, { emitEvents: false });
      pulseUntil = performance.now() + 3200;
    };
    window.addEventListener('mf-directory-focus-building', handleDirectoryFocus);

    const handlePointerDown = (event) => {
      cancelFocusAnim();
      pointerStart = {
        x: event.clientX,
        y: event.clientY,
      };
    };

    const handlePointerMove = (event) => {
      if (pointerStart || isMobile) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(registry.pickables, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const handlePointerUp = (event) => {
      if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 10) {
        pointerStart = null;
        return;
      }
      pointerStart = null;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(registry.pickables, false);
      if (!hits.length) {
        clearSelection();
        return;
      }

      const hitSpecIdx = hits[0].object?.userData?.islandSpecIndex;
      if (hitSpecIdx === undefined || hitSpecIdx === null) {
        clearSelection();
        return;
      }
      applySpecSelection(hitSpecIdx, { emitEvents: true });
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(host);
    window.addEventListener('resize', resize);

    const syncLightingAndFog = (nightEnabled) => {
      applyNightMode(scene, renderer, lights, envSys.oceanMaterial, nightEnabled, skyDome.material, environments);
      if (nightEnabled) {
        lights.hemi.intensity = 0.88;
        lights.hemi.groundColor.set('#1a2a3e');
        lights.sun.intensity = 0.85;
      }
      scene.traverse((obj) => {
        const list = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
        list.forEach((m) => {
          if (m?.name === 'mf-neon-purple' || m?.name === 'mf-neon-blue') {
            m.emissiveIntensity = nightEnabled ? 2.15 : 0.24;
          }
        });
      });
      // Keep distant mountains, harbor, and boardwalk crystal clear at scenic zoom levels
      if (scene.fog) {
        scene.fog.near = nightEnabled ? 225 : 240;
        scene.fog.far = nightEnabled ? 490 : 540;
        envSys.oceanMaterial.uniforms.uFogNear.value = scene.fog.near;
        envSys.oceanMaterial.uniforms.uFogFar.value = scene.fog.far;
      }
      renderer.toneMappingExposure = nightEnabled ? 1.04 : 1.08;
    };

    syncLightingAndFog(nightRef.current);
    let lastNightApplied = nightRef.current;

    let frame = 0;
    let timer = 0;
    let disposed = false;
    let isHidden = document.hidden;
    let staticTicksLeft = isStaticQA ? 3 : 0;
    const clock = new THREE.Clock();

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden) clock.getDelta();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const requestStaticRender = () => {
      if (disposed || !isStaticQA) return;
      staticTicksLeft = Math.max(staticTicksLeft, 2);
      if (!frame) {
        frame = window.requestAnimationFrame(animate);
      }
    };
    renderTriggerRef.current = requestStaticRender;

    const onControlChange = () => {
      requestStaticRender();
    };
    if (isStaticQA) {
      controls.addEventListener('change', onControlChange);
    }

    const scheduleNext = (frameMs) => {
      if (disposed) return;
      if (isStaticQA) {
        staticTicksLeft = Math.max(0, staticTicksLeft - 1);
        if (staticTicksLeft <= 0) {
          frame = 0;
          return;
        }
        frame = window.requestAnimationFrame(animate);
        return;
      }
      if (isSoftwareGL || frameMs > 42) {
        const pauseMs = isSoftwareGL ? Math.max(90, Math.min(220, frameMs * 0.8)) : 24;
        timer = window.setTimeout(() => {
          if (!disposed) frame = window.requestAnimationFrame(animate);
        }, pauseMs);
      } else {
        frame = window.requestAnimationFrame(animate);
      }
    };

    const animate = () => {
      frame = 0;
      if (disposed) return;
      if (isHidden) {
        scheduleNext(0);
        return;
      }

      const t0 = performance.now();
      const delta = isStaticQA ? 0.032 : Math.min(clock.getDelta(), 0.05);
      const elapsed = isStaticQA ? 3.2 : clock.getElapsedTime();

      if (lastNightApplied !== nightRef.current) {
        syncLightingAndFog(nightRef.current);
        lastNightApplied = nightRef.current;
      }

      envSys.update(elapsed, delta, nightRef.current);
      transportSys.update(delta, elapsed);
      coreSys.update(elapsed, nightRef.current);
      districtSys.update(delta, elapsed, nightRef.current);

      if (focusAnim) {
        const nowMs = performance.now();
        const rawT = Math.min(1, Math.max(0, (nowMs - focusAnim.startTime) / focusAnim.duration));
        const t = 1 - Math.pow(1 - rawT, 3);
        controls.target.lerpVectors(focusAnim.startTarget, focusAnim.endTarget, t);
        camera.position.lerpVectors(focusAnim.startPos, focusAnim.endPos, t);
        if (rawT >= 1) {
          const completed = focusAnim;
          focusAnim = null;
          const detail = applySpecSelection(completed.matchedIdx, { emitEvents: true });
          if (detail) {
            window.dispatchEvent(new CustomEvent('mf-directory-arrived', {
              detail: { ...detail, openPanel: completed.requestDetail?.openPanel !== false },
            }));
          }
        }
      }

      // Softly clamp pan center within coastal horizon bounds
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -95, 95);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -80, 80);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, -2, 24);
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
        beaconDiamond.rotation.y = elapsed * 1.8;
        beaconDiamond.position.y = ((registry.specs[selectedSpecIdx]?.height) || 8) + 2.6 + Math.sin(elapsed * 3) * 0.45;
      }

      renderer.render(scene, camera);
      const frameMs = performance.now() - t0;
      scheduleNext(frameMs);
    };
    animate();

    return () => {
      disposed = true;
      renderTriggerRef.current = null;
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      if (isStaticQA) controls.removeEventListener('change', onControlChange);
      document.removeEventListener('visibilitychange', handleVisibility);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('mf-building-clear', handleExternalClear);
      window.removeEventListener('mf-directory-focus-building', handleDirectoryFocus);
      controls.removeEventListener('start', cancelFocusAnim);
      controls.dispose();

      const geometries = new Set();
      const materials = new Set();
      scene.traverse((obj) => {
        if (obj.geometry) geometries.add(obj.geometry);
        if (obj.material) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          list.forEach((m) => materials.add(m));
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envSys.coastTex?.dispose();
      islandTex.dispose();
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
        aria-label="Interactive Three.js Smart Island map"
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
          title="جهت شمال"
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
              transform: 'rotate(0deg)',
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
