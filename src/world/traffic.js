import * as THREE from 'three';
import { HORIZONTAL_ROADS, VERTICAL_ROADS, ROAD_BOUNDS, ROAD_WIDTH, MAP_SCALE, toWorld } from './cityPlan.js';

export function addTrafficSystem(scene, innerIslandPoints, textures = null) {
  let randomSeed = 20261215;
  const random = () => {
    randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
    return randomSeed / 4294967296;
  };

  const isInsideIsland = (x, z) => {
    let inside = false;
    for (let i = 0, j = innerIslandPoints.length - 1; i < innerIslandPoints.length; j = i++) {
      const a = innerIslandPoints[i];
      const b = innerIslandPoints[j];
      const crosses =
        (a.y > z) !== (b.y > z) &&
        x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y + 1e-9) + a.x;
      if (crosses) inside = !inside;
    }
    return inside;
  };

  // Traffic is constrained to the asphalt footprint, never merely to the island polygon.
  const isOnRoadSurface = (worldX, worldZ) => {
    const mapX = 1300 + worldZ / 0.04;
    const mapY = 1350 - worldX / 0.04;
    const halfRoad = (ROAD_WIDTH / 2 - 0.1) / MAP_SCALE;
    const within = (value, min, max) => value >= min - halfRoad && value <= max + halfRoad;
    const onHorizontal = within(mapX, ROAD_BOUNDS.x1, ROAD_BOUNDS.x2) &&
      HORIZONTAL_ROADS.some((roadY) => Math.abs(mapY - roadY) <= halfRoad);
    const onVertical = within(mapY, ROAD_BOUNDS.y1, ROAD_BOUNDS.y2) &&
      VERTICAL_ROADS.some((roadX) => Math.abs(mapX - roadX) <= halfRoad);
    const onPerimeter =
      (within(mapY, ROAD_BOUNDS.y1, ROAD_BOUNDS.y2) &&
        (Math.abs(mapX - ROAD_BOUNDS.x1) <= halfRoad || Math.abs(mapX - ROAD_BOUNDS.x2) <= halfRoad)) ||
      (within(mapX, ROAD_BOUNDS.x1, ROAD_BOUNDS.x2) &&
        (Math.abs(mapY - ROAD_BOUNDS.y1) <= halfRoad || Math.abs(mapY - ROAD_BOUNDS.y2) <= halfRoad));
    return onHorizontal || onVertical || onPerimeter;
  };

  const routeDefinitions = [];
  HORIZONTAL_ROADS.forEach((y, row) => {
    routeDefinitions.push({ x1: 520, y1: y, x2: 2100, y2: y, laneSide: 1, axis: 'mainA', row });
    routeDefinitions.push({ x1: 2100, y1: y, x2: 520, y2: y, laneSide: 1, axis: 'mainA', row });
  });
  VERTICAL_ROADS.forEach((x, col) => {
    routeDefinitions.push({ x1: x, y1: 620, x2: x, y2: 2580, laneSide: 1, axis: 'mainB', col });
    routeDefinitions.push({ x1: x, y1: 2580, x2: x, y2: 620, laneSide: 1, axis: 'mainB', col });
  });
  // Add the four visible perimeter streets as one-way lanes in both directions.
  const { x1: roadX1, x2: roadX2, y1: roadY1, y2: roadY2 } = ROAD_BOUNDS;
  [
    [roadX1, roadY1, roadX2, roadY1], [roadX2, roadY1, roadX1, roadY1],
    [roadX2, roadY1, roadX2, roadY2], [roadX2, roadY2, roadX2, roadY1],
    [roadX2, roadY2, roadX1, roadY2], [roadX1, roadY2, roadX2, roadY2],
    [roadX1, roadY2, roadX1, roadY1], [roadX1, roadY1, roadX1, roadY2],
  ].forEach(([x1, y1, x2, y2]) => {
    routeDefinitions.push({ x1, y1, x2, y2, laneSide: 1, axis: 'perimeter' });
  });
  for (let i = routeDefinitions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [routeDefinitions[i], routeDefinitions[j]] = [routeDefinitions[j], routeDefinitions[i]];
  }

  // Signalized 5 x 5 intersections using shared geometries and state-cached material updates.
  const signalGroup = new THREE.Group();
  signalGroup.name = '25-signalized-intersections';
  const trafficSignals = [];
  const signalPostGeo = new THREE.CylinderGeometry(0.055, 0.07, 2.45, 7);
  const signalHousingGeo = new THREE.BoxGeometry(0.42, 1.05, 0.34);
  const signalBulbGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const signalHousingMat = new THREE.MeshStandardMaterial({ color: '#1b2025', roughness: 0.55, metalness: 0.45 });
  const signalPoleMat = new THREE.MeshStandardMaterial({ color: '#4d5558', roughness: 0.48, metalness: 0.65 });

  // Off/On shared bulb materials per color and day/night state (6 x 2 = 12 materials vs 150 clones!).
  const offBulbMat = new THREE.MeshStandardMaterial({ color: '#292d30', emissive: '#000000', emissiveIntensity: 0 });
  const activeDayMats = {
    red: new THREE.MeshStandardMaterial({ color: '#ff3328', emissive: '#ff1c12', emissiveIntensity: 2.1 }),
    yellow: new THREE.MeshStandardMaterial({ color: '#ffd33d', emissive: '#ffc21a', emissiveIntensity: 2.1 }),
    green: new THREE.MeshStandardMaterial({ color: '#39f58a', emissive: '#25f078', emissiveIntensity: 2.1 }),
  };
  const activeNightMats = {
    red: new THREE.MeshStandardMaterial({ color: '#ff3328', emissive: '#ff1c12', emissiveIntensity: 3.4 }),
    yellow: new THREE.MeshStandardMaterial({ color: '#ffd33d', emissive: '#ffc21a', emissiveIntensity: 3.4 }),
    green: new THREE.MeshStandardMaterial({ color: '#39f58a', emissive: '#25f078', emissiveIntensity: 3.4 }),
  };

  const buildSignalHead = (x, z, rotation = 0) => {
    const post = new THREE.Mesh(signalPostGeo, signalPoleMat);
    post.position.set(x, 1.65, z);
    post.castShadow = true;
    signalGroup.add(post);
    const housing = new THREE.Mesh(signalHousingGeo, signalHousingMat);
    housing.position.set(x, 2.95, z);
    housing.rotation.y = rotation;
    signalGroup.add(housing);
    const bulbs = {};
    [['red', 3.27], ['yellow', 2.96], ['green', 2.65]].forEach(([name, y]) => {
      const bulb = new THREE.Mesh(signalBulbGeo, offBulbMat);
      bulb.position.set(x, y, z + 0.19);
      signalGroup.add(bulb);
      bulbs[name] = bulb;
    });
    return bulbs;
  };

  for (let row = 0; row < HORIZONTAL_ROADS.length; row += 1) {
    for (let col = 0; col < VERTICAL_ROADS.length; col += 1) {
      const point = toWorld(VERTICAL_ROADS[col], HORIZONTAL_ROADS[row]);
      trafficSignals.push({
        row,
        col,
        index: row * VERTICAL_ROADS.length + col,
        mainABulbs: buildSignalHead(point.x + 0.78, point.z + 0.78, 0),
        mainBBulbs: buildSignalHead(point.x - 0.78, point.z - 0.78, Math.PI / 2),
        lastA: null,
        lastB: null,
        lastNight: null,
      });
    }
  }
  scene.add(signalGroup);

  // Shared car geometries & metallic glossy paint materials across all vehicles.
  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'animated-visible-traffic';
  const carBodyGeo = new THREE.BoxGeometry(2.58, 0.62, 1.24);
  const carHoodGeo = new THREE.BoxGeometry(0.82, 0.12, 1.18);
  const carCabinGeo = new THREE.BoxGeometry(1.38, 0.56, 1.04);
  const carRoofGeo = new THREE.BoxGeometry(1.18, 0.08, 0.98);
  const carWheelGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.19, 10);
  const carHubGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.205, 8);
  const carLampGeo = new THREE.BoxGeometry(0.12, 0.13, 0.18);
  const carShadowGeo = new THREE.PlaneGeometry(3.2, 1.8);
  const carBeamGeo = new THREE.PlaneGeometry(2.1, 1.2);

  const carPaletteMats = [
    { color: '#f2ca44', emissive: '#6b4a12' },
    { color: '#2174cf', emissive: '#123d69' },
    { color: '#e64538', emissive: '#641c16' },
    { color: '#f0eae0', emissive: '#625b4b' },
    { color: '#339e68', emissive: '#174a2d' },
    { color: '#de7930', emissive: '#623412' },
    { color: '#9eaec0', emissive: '#46505c' },
  ].map((paint) => {
    const mat = new THREE.MeshStandardMaterial({
      color: paint.color,
      emissive: paint.emissive,
      emissiveIntensity: 0.08,
      roughness: 0.26,
      metalness: 0.42,
    });
    mat.name = 'mf-car-paint';
    return mat;
  });

  const glassMaterial = new THREE.MeshStandardMaterial({
    color: '#2e4e63',
    emissive: '#28526e',
    emissiveIntensity: 0.1,
    roughness: 0.1,
    metalness: 0.72,
  });
  glassMaterial.name = 'mf-car-glass';
  const tireMaterial = new THREE.MeshStandardMaterial({ color: '#1f2326', roughness: 0.92 });
  const rimMaterial = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.25, metalness: 0.8 });
  const headlampMaterial = new THREE.MeshBasicMaterial({ color: '#fff6cc', transparent: true, opacity: 0.18 });
  headlampMaterial.name = 'mf-car-headlamp';
  const taillampMaterial = new THREE.MeshBasicMaterial({ color: '#ff3028' });
  const carShadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    map: textures?.softShadowMap || null,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const headlightConeMat = new THREE.MeshBasicMaterial({
    color: '#ffe9a8',
    map: textures?.lampGlowMap || null,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  headlightConeMat.name = 'mf-car-headlight-cone';

  const trafficVehicles = [];
  const routeGroups = []; // Pre-grouped once (zero per-frame Map allocation!).

  for (const [routeIndex, definition] of routeDefinitions.entries()) {
    const { x1, y1, x2, y2, laneSide } = definition;
    const a = toWorld(x1, y1);
    const b = toWorld(x2, y2);
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length;
    const nz = dx / length;
    const laneOffset = laneSide * 0.22;
    const route = {
      startX: a.x + nx * laneOffset,
      startZ: a.z + nz * laneOffset,
      endX: b.x + nx * laneOffset,
      endZ: b.z + nz * laneOffset,
      length,
      angle: Math.atan2(-dz, dx),
      axis: definition.axis,
      crossings: [],
      safeStart: 0,
      safeEnd: 1,
    };

    const safeSamples = [];
    for (let sample = 0; sample <= 200; sample += 1) {
      const t = sample / 200;
      const sampleX = route.startX + (route.endX - route.startX) * t;
      const sampleZ = route.startZ + (route.endZ - route.startZ) * t;
      if (isInsideIsland(sampleX, sampleZ) && isOnRoadSurface(sampleX, sampleZ)) {
        safeSamples.push(t);
      }
    }
    if (safeSamples.length < 20) continue;
    route.safeStart = Math.max(0, safeSamples[0] + 0.006);
    route.safeEnd = Math.min(1, safeSamples[safeSamples.length - 1] - 0.006);
    if (route.safeEnd - route.safeStart < 0.2) continue;

    if (definition.axis === 'mainA') {
      VERTICAL_ROADS.forEach((crossX, col) => {
        const t = (crossX - definition.x1) / (definition.x2 - definition.x1);
        if (t > 0.025 && t < 0.975) route.crossings.push({ t, signalIndex: definition.row * VERTICAL_ROADS.length + col });
      });
    } else {
      HORIZONTAL_ROADS.forEach((crossY, row) => {
        const t = (crossY - definition.y1) / (definition.y2 - definition.y1);
        if (t > 0.025 && t < 0.975) route.crossings.push({ t, signalIndex: row * VERTICAL_ROADS.length + definition.col });
      });
    }
    route.crossings.sort((left, right) => left.t - right.t);

    const vehiclesOnRoute = [];
    const count = routeIndex < 10 ? 5 : 4;
    for (let i = 0; i < count; i += 1) {
      const car = new THREE.Group();
      const bodyMaterial = carPaletteMats[Math.floor(random() * carPaletteMats.length)];
      const body = new THREE.Mesh(carBodyGeo, bodyMaterial);
      body.position.y = 0.58;
      body.castShadow = true;
      car.add(body);
      const hood = new THREE.Mesh(carHoodGeo, bodyMaterial);
      hood.position.set(0.84, 0.9, 0);
      hood.rotation.z = -0.14;
      car.add(hood);
      const cabin = new THREE.Mesh(carCabinGeo, glassMaterial);
      cabin.position.set(-0.08, 1.15, 0);
      cabin.castShadow = true;
      car.add(cabin);
      const roof = new THREE.Mesh(carRoofGeo, bodyMaterial);
      roof.position.set(-0.1, 1.44, 0);
      car.add(roof);
      const wheels = [];
      [-0.8, 0.8].forEach((x) =>
        [-0.56, 0.56].forEach((z) => {
          const wheel = new THREE.Mesh(carWheelGeo, tireMaterial);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(x, 0.3, z);
          car.add(wheel);
          const hub = new THREE.Mesh(carHubGeo, rimMaterial);
          hub.rotation.x = Math.PI / 2;
          hub.position.set(x, 0.3, z);
          car.add(hub);
          wheels.push(wheel);
        })
      );
      [-0.44, 0.44].forEach((z) => {
        const frontLamp = new THREE.Mesh(carLampGeo, headlampMaterial);
        frontLamp.position.set(1.3, 0.62, z);
        car.add(frontLamp);
        const rearLamp = new THREE.Mesh(carLampGeo, taillampMaterial);
        rearLamp.position.set(-1.3, 0.62, z);
        car.add(rearLamp);
      });
      // Soft contact shadow blob & subtle night headlight glow pool.
      const blob = new THREE.Mesh(carShadowGeo, carShadowMat);
      blob.rotation.x = -Math.PI / 2;
      blob.position.set(0, 0.08, 0);
      car.add(blob);
      const beam = new THREE.Mesh(carBeamGeo, headlightConeMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(2.35, 0.11, 0);
      car.add(beam);

      car.scale.set(0.78, 0.9, 0.72);
      let progress = route.safeStart + random() * (route.safeEnd - route.safeStart);
      // Never spawn a vehicle inside an intersection conflict zone.
      for (const crossing of route.crossings) {
        const clearRadius = 4.2 / route.length;
        if (Math.abs(progress - crossing.t) < clearRadius) {
          progress = crossing.t + clearRadius;
          if (progress > route.safeEnd) progress = crossing.t - clearRadius;
          progress = Math.max(route.safeStart, Math.min(route.safeEnd, progress));
        }
      }
      const lateralJitter = (random() - 0.5) * 0.08;
      car.position.set(
        route.startX + (route.endX - route.startX) * progress + nx * lateralJitter,
        0.94,
        route.startZ + (route.endZ - route.startZ) * progress + nz * lateralJitter
      );
      car.rotation.y = route.angle;
      car.userData.isTrafficVehicle = true;
      car.traverse((part) => {
        part.renderOrder = 10;
      });
      trafficGroup.add(car);
      const vehicle = {
        car,
        route,
        progress,
        nextProgress: progress,
        speed: 2.4 + random() * 1.8,
        wheels,
        stopped: false,
      };
      trafficVehicles.push(vehicle);
      vehiclesOnRoute.push(vehicle);
    }
    routeGroups.push({ route, vehicles: vehiclesOnRoute, gap: 2.35 / route.length });
  }
  scene.add(trafficGroup);

  const cycleLength = 24;
  const getSignalState = (elapsed, axis, index) => {
    const phase = (elapsed + (index % 5) * 1.35 + Math.floor(index / 5) * 0.85) % cycleLength;
    if (axis === 'mainA') return phase < 9 ? 'green' : phase < 11 ? 'yellow' : 'red';
    return phase >= 13 && phase < 22 ? 'green' : phase >= 22 ? 'yellow' : 'red';
  };

  const paintHead = (bulbs, state, isNight) => {
    const activeSet = isNight ? activeNightMats : activeDayMats;
    bulbs.red.material = state === 'red' ? activeSet.red : offBulbMat;
    bulbs.yellow.material = state === 'yellow' ? activeSet.yellow : offBulbMat;
    bulbs.green.material = state === 'green' ? activeSet.green : offBulbMat;
  };

  const updateTraffic = (delta, elapsed, isNight) => {
    for (let i = 0; i < trafficSignals.length; i += 1) {
      const signal = trafficSignals[i];
      const aState = getSignalState(elapsed, 'mainA', signal.index);
      const bState = getSignalState(elapsed, 'mainB', signal.index);
      if (signal.lastA !== aState || signal.lastNight !== isNight) {
        paintHead(signal.mainABulbs, aState, isNight);
        signal.lastA = aState;
      }
      if (signal.lastB !== bState || signal.lastNight !== isNight) {
        paintHead(signal.mainBBulbs, bState, isNight);
        signal.lastB = bState;
      }
      signal.lastNight = isNight;
    }

    let stoppedCount = 0;
    let totalProgress = 0;

    // Reserve each intersection for one axis at a time. Vehicles already past
    // the stop line retain the intersection until their rear has cleared it.
    const intersectionReservations = new Map();
    for (const vehicle of trafficVehicles) {
      for (const crossing of vehicle.route.crossings) {
        const stopLine = crossing.t - 1.35 / vehicle.route.length;
        const clearLine = crossing.t + 2.85 / vehicle.route.length;
        if (vehicle.progress >= stopLine && vehicle.progress <= clearLine) {
          const reservedAxis = intersectionReservations.get(crossing.signalIndex);
          if (!reservedAxis || reservedAxis === vehicle.route.axis) {
            intersectionReservations.set(crossing.signalIndex, vehicle.route.axis);
          }
        }
      }
    }

    for (let r = 0; r < routeGroups.length; r += 1) {
      const { route, vehicles, gap } = routeGroups[r];
      for (let i = 0; i < vehicles.length; i += 1) {
        const vehicle = vehicles[i];
        let nextProgress = vehicle.progress + (vehicle.speed * delta) / route.length;
        if (nextProgress > route.safeEnd) nextProgress = route.safeStart;
        let blockedAt = null;

        for (let c = 0; c < route.crossings.length; c += 1) {
          const crossing = route.crossings[c];
          const stopLine = crossing.t - 1.35 / route.length;
          const clearLine = crossing.t + 2.85 / route.length;

          // Once the vehicle has crossed the stop line it must clear the box,
          // even if the light changes to yellow/red while it is inside.
          if (vehicle.progress >= stopLine) {
            if (vehicle.progress <= clearLine) {
              const reservedAxis = intersectionReservations.get(crossing.signalIndex);
              if (!reservedAxis || reservedAxis === route.axis) {
                intersectionReservations.set(crossing.signalIndex, route.axis);
              }
            }
            continue;
          }

          if (nextProgress > stopLine) {
            const signalIsGreen =
              getSignalState(elapsed, route.axis, crossing.signalIndex) === 'green';
            const reservedAxis = intersectionReservations.get(crossing.signalIndex);
            const conflictIsClear = !reservedAxis || reservedAxis === route.axis;

            if (!signalIsGreen || !conflictIsClear) {
              blockedAt = stopLine;
              break;
            }

            // Claim the crossing immediately so a perpendicular route processed
            // later in this frame cannot enter the same intersection.
            intersectionReservations.set(crossing.signalIndex, route.axis);
          }

          if (crossing.t > vehicle.progress + 0.015) break;
        }

        if (blockedAt !== null && nextProgress > blockedAt) {
          nextProgress = Math.max(vehicle.progress, blockedAt);
          vehicle.stopped = true;
        } else {
          vehicle.stopped = false;
        }
        vehicle.nextProgress = nextProgress;
        vehicle.progress = nextProgress;
      }

      vehicles.sort((a, b) => a.progress - b.progress);
      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = vehicles.length - 1; i > 0; i -= 1) {
          const front = vehicles[i];
          const behind = vehicles[i - 1];
          if (front.progress - behind.progress < gap) {
            behind.progress = Math.max(route.safeStart, front.progress - gap);
          }
        }
      }
      const first = vehicles[0];
      const last = vehicles[vehicles.length - 1];
      if (first.progress + 1 - last.progress < gap) {
        last.progress = Math.max(first.progress, last.progress - gap);
      }

      for (let i = 0; i < vehicles.length; i += 1) {
        const vehicle = vehicles[i];
        if (vehicle.progress < vehicle.nextProgress - 0.00001) vehicle.stopped = true;
        const t = vehicle.progress;
        vehicle.car.position.x = route.startX + (route.endX - route.startX) * t;
        vehicle.car.position.y = 0.94;
        vehicle.car.position.z = route.startZ + (route.endZ - route.startZ) * t;
        if (vehicle.stopped) stoppedCount += 1;
        totalProgress += t;
        const spin = vehicle.stopped ? 0 : vehicle.speed * delta * 1.7;
        if (spin) {
          for (let w = 0; w < vehicle.wheels.length; w += 1) {
            vehicle.wheels[w].rotation.z -= spin;
          }
        }
      }
    }

    return {
      stoppedCount,
      totalProgress,
      primaryPhase: getSignalState(elapsed, 'mainA', 0),
    };
  };

  return {
    vehicleCount: trafficVehicles.length,
    signalCount: trafficSignals.length,
    updateTraffic,
  };
}
