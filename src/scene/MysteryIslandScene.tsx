import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  clampToMysteryIsland,
  generateMysteryIsland,
  type MysteryIslandLayout,
} from '../data/mysteryIslandGen';
import { useGameStore } from '../store/useGameStore';
import type { FishingPhase } from '../types/game';
import { playCozyChime } from '../utils/sound';

const SHELL_PASTEL_COLORS = ['#FFF0F6', '#FFE4C8', '#D8F4FF', '#F5E2FF'];

function createDragChecker() {
  let downX = 0;
  let downY = 0;
  let hasDown = false;
  return {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      downX = e.clientX;
      downY = e.clientY;
      hasDown = true;
    },
    isDrag: (e: ThreeEvent<MouseEvent>) => {
      if (!hasDown) return false;
      return Math.hypot(e.clientX - downX, e.clientY - downY) > 10;
    },
  };
}

export function MysteryIslandScene() {
  const mysteryIsland = useGameStore((s) => s.worldState.mysteryIsland);
  const walkMarker = useGameStore((s) => s.walkMarker);
  const fishing = useGameStore((s) => s.fishing);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setAvatarTarget = useGameStore((s) => s.setAvatarTarget);
  const startFishing = useGameStore((s) => s.startFishing);
  const forageMysterySpot = useGameStore((s) => s.forageMysterySpot);
  const openMysteryChest = useGameStore((s) => s.openMysteryChest);
  const setMysteryModalOpen = useGameStore((s) => s.setMysteryModalOpen);

  const layout = useMemo(
    () => generateMysteryIsland(mysteryIsland.seed, mysteryIsland.biome),
    [mysteryIsland.seed, mysteryIsland.biome]
  );
  const palette = layout.biomeConfig.palette;

  const drag = useMemo(() => createDragChecker(), []);
  const foamGroupRef = useRef<THREE.Group>(null);
  const pondFoamRef = useRef<THREE.Mesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);

  const pierYaw = useMemo(
    () => Math.atan2(layout.pierPos[0], layout.pierPos[2]),
    [layout.pierPos]
  );

  // World positions derived from pier orientation for the moored sailboat & fishing bobber
  const { boatPos, rodAnchor, bobberPos } = useMemo(() => {
    const [px, , pz] = layout.pierPos;
    const fx = Math.sin(pierYaw);
    const fz = Math.cos(pierYaw);
    const rx = Math.cos(pierYaw);
    const rz = -Math.sin(pierYaw);

    return {
      boatPos: [px + fx * 1.55 + rx * 1.6, -0.34, pz + fz * 1.55 + rz * 1.6] as [
        number,
        number,
        number,
      ],
      rodAnchor: new THREE.Vector3(px + fx * 2.15, 0.5, pz + fz * 2.15),
      bobberPos: [px + fx * 3.05, -0.35, pz + fz * 3.05] as [number, number, number],
    };
  }, [layout.pierPos, pierYaw]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // Gentle animated shore foam rings around each organic lobe
    if (foamGroupRef.current) {
      const children = foamGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const pulse = 1 + Math.sin(t * 1.35 + i * 0.85) * 0.022;
        children[i].scale.set(pulse, pulse, 1);
      }
    }

    // Gentle central tidepool shimmer ring
    if (pondFoamRef.current) {
      const p = 0.94 + Math.sin(t * 1.8) * 0.05;
      pondFoamRef.current.scale.set(p, p, 1);
    }

    // Gently drifting pastel sky clouds in a single loop
    if (cloudGroupRef.current) {
      const clouds = cloudGroupRef.current.children;
      for (let i = 0; i < clouds.length; i++) {
        clouds[i].position.x = Math.sin(t * 0.13 + i * 1.95) * 6.2;
        clouds[i].position.y = 4.7 + Math.sin(t * 0.58 + i) * 0.2 + (i % 2) * 0.65;
      }
    }
  });

  const handleGroundClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    const [cx, cz] = clampToMysteryIsland(layout, e.point.x, e.point.z);
    setAvatarTarget([cx, 0, cz]);
  };

  const handlePierTipTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    startFishing();
  };

  const handleSailboatTap = () => {
    playCozyChime(soundEnabled);
    setMysteryModalOpen(true);
  };

  const handleForageTap = (idx: number) => {
    playCozyChime(soundEnabled);
    forageMysterySpot(idx);
  };

  const handleChestTap = () => {
    if (mysteryIsland.chestOpened) return;
    playCozyChime(soundEnabled);
    openMysteryChest();
  };

  return (
    <group>
      {/* Wide Pastel Ocean Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 0]}>
        <circleGeometry args={[70, 48]} />
        <meshStandardMaterial color={palette.water} roughness={0.24} metalness={0.04} />
      </mesh>

      {/* Animated Shore Foam Rings Around Each Organic Lobe */}
      <group ref={foamGroupRef}>
        {layout.lobes.map((lobe, idx) => (
          <mesh
            key={`foam-${idx}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[lobe.x, -0.39 + idx * 0.001, lobe.z]}
          >
            <ringGeometry args={[lobe.r + 0.58, lobe.r + 1.08, 36]} />
            <meshBasicMaterial
              color={palette.waterFoam}
              transparent
              opacity={0.76}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Sandy Beach Cylinders per Organic Lobe (top at y = -0.15 so beach shells rest flush) */}
      {layout.lobes.map((lobe, idx) => (
        <mesh
          key={`sand-${idx}`}
          position={[lobe.x, -0.32 - idx * 0.002, lobe.z]}
          onPointerDown={drag.onPointerDown}
          onClick={handleGroundClick}
        >
          <cylinderGeometry args={[lobe.r + 0.56, lobe.r + 0.92, 0.34, 34]} />
          <meshStandardMaterial color={palette.sand} roughness={0.44} />
        </mesh>
      ))}

      {/* Walkable Grassy Plateau Cylinders per Organic Lobe (top at y = +0.01) */}
      {layout.lobes.map((lobe, idx) => (
        <mesh
          key={`grass-${idx}`}
          position={[lobe.x, -0.13 - idx * 0.0015, lobe.z]}
          onPointerDown={drag.onPointerDown}
          onClick={handleGroundClick}
        >
          <cylinderGeometry args={[lobe.r - 0.04, lobe.r + 0.08, 0.28, 34]} />
          <meshStandardMaterial color={palette.grass} roughness={0.38} />
        </mesh>
      ))}

      {/* Rounded Pastel Hills Framing Back & Sides (y = 0 matches getMysterySurfaceY exactly) */}
      {layout.hills.map((hill, idx) => (
        <mesh
          key={`hill-${idx}`}
          position={[hill.x, 0, hill.z]}
          scale={[hill.rx, hill.ry, hill.rz]}
        >
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={palette.hill} roughness={0.4} />
        </mesh>
      ))}

      {/* Sparkling Central Tidepool / Lagoon */}
      <group position={[layout.pond.x, 0, layout.pond.z]}>
        {/* Soft sandy/pebble shoreline collar */}
        <mesh position={[0, 0.012, 0]}>
          <cylinderGeometry args={[layout.pond.r + 0.16, layout.pond.r + 0.24, 0.032, 28]} />
          <meshStandardMaterial color={palette.sand} roughness={0.46} />
        </mesh>
        {/* Shimmering lagoon water surface */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[layout.pond.r, 28]} />
          <meshStandardMaterial
            color={palette.water}
            emissive={palette.water}
            emissiveIntensity={0.14}
            roughness={0.18}
            metalness={0.08}
          />
        </mesh>
        {/* Animated pastel water foam shimmer ring */}
        <mesh ref={pondFoamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
          <ringGeometry args={[layout.pond.r * 0.68, layout.pond.r * 0.84, 24]} />
          <meshBasicMaterial
            color={palette.waterFoam}
            transparent
            opacity={0.7}
            depthWrite={false}
          />
        </mesh>
        {/* Two cute lily pads resting on the tidepool */}
        <mesh
          position={[layout.pond.r * 0.32, 0.04, -layout.pond.r * 0.22]}
          rotation={[-Math.PI / 2, 0, 0.4]}
        >
          <circleGeometry args={[0.17, 12, 0, Math.PI * 1.82]} />
          <meshStandardMaterial color={palette.grass} roughness={0.34} />
        </mesh>
        <mesh
          position={[-layout.pond.r * 0.28, 0.04, layout.pond.r * 0.28]}
          rotation={[-Math.PI / 2, 0, 2.4]}
        >
          <circleGeometry args={[0.14, 12, 0, Math.PI * 1.82]} />
          <meshStandardMaterial color={palette.hill} roughness={0.34} />
        </mesh>
      </group>

      {/* Ultra-Light Batched InstancedMesh Nature Props (~7 draw calls for 100+ props!) */}
      <MysteryNatureInstances
        key={`nature-${mysteryIsland.seed}-${mysteryIsland.biome}`}
        layout={layout}
      />

      {/* Wooden Arrival Pier Projecting Cleanly into Open Ocean */}
      <group position={layout.pierPos} rotation={[0, pierYaw, 0]}>
        {[-0.36, 0, 0.36, 0.72, 1.08, 1.44, 1.8, 2.16].map((zOff, i) => (
          <mesh key={`plank-${i}`} position={[0, 0, zOff]}>
            <boxGeometry args={[1.14, 0.08, 0.28]} />
            <meshStandardMaterial color="#DFBA98" roughness={0.44} />
          </mesh>
        ))}
        {/* Side support stringers */}
        {[-0.44, 0.44].map((xOff, i) => (
          <mesh key={`str-${i}`} position={[xOff, -0.065, 0.9]}>
            <boxGeometry args={[0.085, 0.07, 2.6]} />
            <meshStandardMaterial color="#C89F7B" roughness={0.45} />
          </mesh>
        ))}
        {/* Wooden pilings into the ocean */}
        {[
          [-0.48, -0.26, 0.14],
          [0.48, -0.26, 0.14],
          [-0.48, -0.26, 1.1],
          [0.48, -0.26, 1.1],
          [-0.48, -0.26, 2.08],
          [0.48, -0.26, 2.08],
        ].map((p, i) => (
          <mesh key={`pile-${i}`} position={p as [number, number, number]}>
            <cylinderGeometry args={[0.07, 0.08, 0.52, 8]} />
            <meshStandardMaterial color="#C59C79" roughness={0.46} />
          </mesh>
        ))}
        {/* Cute cream-capped mooring bollards at pier tip */}
        {[-0.48, 0.48].map((xOff, i) => (
          <group key={`bollard-${i}`} position={[xOff, 0.04, 2.08]}>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.06, 0.068, 0.2, 8]} />
              <meshStandardMaterial color="#C59C79" roughness={0.44} />
            </mesh>
            <mesh position={[0, 0.21, 0]}>
              <sphereGeometry args={[0.064, 8, 8]} />
              <meshStandardMaterial color="#FFF4E6" roughness={0.34} />
            </mesh>
          </group>
        ))}
        {/* Generous tappable fishing target at outer pier tip */}
        <mesh
          position={[0, 0.26, 1.9]}
          onPointerDown={drag.onPointerDown}
          onClick={handlePierTipTap}
        >
          <boxGeometry args={[1.45, 0.7, 1.18]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Moored Pastel Sailboat beside the Arrival Pier */}
      <MysterySailboat
        position={boatPos}
        baseYaw={pierYaw - 0.9}
        accentColor={palette.flowerColors[0]}
        sailStripeColor={palette.flowerColors[1]}
        foamColor={palette.waterFoam}
        onTap={handleSailboatTap}
      />

      {/* Bobbing 3D Fishing Bobber off Mystery Pier Tip when Fishing */}
      {fishing.phase !== 'idle' && (
        <MysteryFishingBobber
          phase={fishing.phase}
          rodAnchor={rodAnchor}
          bobberPos={bobberPos}
          foamColor={palette.waterFoam}
        />
      )}

      {/* 3 Rare Mystery Forage Nodes */}
      {layout.forageSpots.map((spot) => {
        if (mysteryIsland.foragedIndices.includes(spot.idx)) return null;
        return (
          <MysteryForageNode
            key={`forage-${mysteryIsland.seed}-${spot.idx}`}
            idx={spot.idx}
            position={[spot.x, spot.y, spot.z]}
            accentColor={palette.flowerColors[spot.idx % 3]}
            onForage={handleForageTap}
          />
        );
      })}

      {/* 1 Hidden Pastel Treasure Chest */}
      <MysteryTreasureChest
        position={layout.chestPos}
        opened={mysteryIsland.chestOpened}
        accentColor={palette.flowerColors[0]}
        onOpen={handleChestTap}
      />

      {/* Tap-to-Walk Ground Ripple Feedback */}
      {walkMarker && (
        <MysteryWalkRipple x={walkMarker.x} z={walkMarker.z} nonce={walkMarker.nonce} />
      )}

      {/* Gently Drifting Pastel Sky Clouds */}
      <group ref={cloudGroupRef}>
        {[-5.2, -1.6, 2.2, 5.4].map((zOff, idx) => (
          <group key={`cloud-${idx}`} position={[0, 4.7, -6.4 + (idx % 2) * 2.4]}>
            <mesh position={[0, 0, zOff * 0.18]}>
              <sphereGeometry args={[0.62, 12, 10]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.86} />
            </mesh>
            <mesh position={[-0.5, -0.08, zOff * 0.18]}>
              <sphereGeometry args={[0.44, 10, 10]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.86} />
            </mesh>
            <mesh position={[0.52, -0.06, zOff * 0.18]}>
              <sphereGeometry args={[0.46, 10, 10]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.86} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ───────────────────────── BATCHED INSTANCED NATURE PROPS ───────────────────────── */

function MysteryNatureInstances({ layout }: { layout: MysteryIslandLayout }) {
  const palette = layout.biomeConfig.palette;

  const puffyTrees = useMemo(
    () => layout.trees.filter((t) => t.kind === 'puffy'),
    [layout.trees]
  );
  const pineTrees = useMemo(
    () => layout.trees.filter((t) => t.kind === 'pine'),
    [layout.trees]
  );

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const puffyCrownRef = useRef<THREE.InstancedMesh>(null);
  const pineCrownRef = useRef<THREE.InstancedMesh>(null);
  const flowerPetalRef = useRef<THREE.InstancedMesh>(null);
  const flowerCenterRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const shellRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const treeColors = [palette.treeA, palette.treeB, palette.treeC];

    // 1. Tree trunks (all trees batched into 1 InstancedMesh)
    const trunkMesh = trunkRef.current;
    if (trunkMesh && layout.trees.length > 0) {
      layout.trees.forEach((tree, i) => {
        const trunkH = tree.kind === 'pine' ? 0.92 : 1.05;
        const baseY = tree.y > 0.05 ? tree.y - 0.06 : tree.y;
        dummy.position.set(tree.x, baseY + trunkH * 0.45 * tree.scale, tree.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(tree.scale, tree.scale * trunkH, tree.scale);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(i, dummy.matrix);

        color.set(palette.trunk);
        color.offsetHSL(0, 0, ((i % 3) - 1) * 0.025);
        trunkMesh.setColorAt(i, color);
      });
      trunkMesh.instanceMatrix.needsUpdate = true;
      if (trunkMesh.instanceColor) trunkMesh.instanceColor.needsUpdate = true;
      trunkMesh.computeBoundingSphere();
    }

    // 2. Puffy tree crowns (3 clustered puffs per puffy tree -> 1 InstancedMesh)
    const puffyMesh = puffyCrownRef.current;
    if (puffyMesh && puffyTrees.length > 0) {
      let idx = 0;
      puffyTrees.forEach((tree, tIdx) => {
        const s = tree.scale;
        const baseY = tree.y > 0.05 ? tree.y - 0.06 : tree.y;
        const yaw = tIdx * 1.37;
        const cos = Math.cos(yaw);
        const sin = Math.sin(yaw);
        const baseColor = treeColors[tree.colorIdx] ?? palette.treeA;
        const puffs: [number, number, number, number, number][] = [
          [0, 1.32, 0, 1.06, 0.025],
          [-0.36, 1.08, 0.22, 0.78, -0.015],
          [0.36, 1.1, -0.18, 0.8, 0.0],
        ];
        for (const [ox, oy, oz, rScale, lightShift] of puffs) {
          const rx = ox * cos - oz * sin;
          const rz = ox * sin + oz * cos;
          dummy.position.set(tree.x + rx * s, baseY + oy * s, tree.z + rz * s);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.setScalar(rScale * s);
          dummy.updateMatrix();
          puffyMesh.setMatrixAt(idx, dummy.matrix);

          color.set(baseColor);
          color.offsetHSL(0, 0, lightShift);
          puffyMesh.setColorAt(idx, color);
          idx++;
        }
      });
      puffyMesh.instanceMatrix.needsUpdate = true;
      if (puffyMesh.instanceColor) puffyMesh.instanceColor.needsUpdate = true;
      puffyMesh.computeBoundingSphere();
    }

    // 3. Pine / tiered tree crowns (3 cone tiers per pine tree -> 1 InstancedMesh)
    const pineMesh = pineCrownRef.current;
    if (pineMesh && pineTrees.length > 0) {
      let idx = 0;
      pineTrees.forEach((tree, tIdx) => {
        const s = tree.scale;
        const baseY = tree.y > 0.05 ? tree.y - 0.06 : tree.y;
        const baseColor = treeColors[tree.colorIdx] ?? palette.treeB;
        const tiers: [number, number, number, number][] = [
          [0.95, 1.06, 1.0, -0.02],
          [1.38, 0.82, 0.9, 0.005],
          [1.76, 0.56, 0.78, 0.03],
        ];
        for (const [oy, rScale, hScale, lightShift] of tiers) {
          dummy.position.set(tree.x, baseY + oy * s, tree.z);
          dummy.rotation.set(0, tIdx * 0.5, 0);
          dummy.scale.set(rScale * s, hScale * s, rScale * s);
          dummy.updateMatrix();
          pineMesh.setMatrixAt(idx, dummy.matrix);

          color.set(baseColor);
          color.offsetHSL(0, 0, lightShift);
          pineMesh.setColorAt(idx, color);
          idx++;
        }
      });
      pineMesh.instanceMatrix.needsUpdate = true;
      if (pineMesh.instanceColor) pineMesh.instanceColor.needsUpdate = true;
      pineMesh.computeBoundingSphere();
    }

    // 4. Flower petals (4 petals per flower -> 1 InstancedMesh) + 5. Flower centers (1 InstancedMesh)
    const petalMesh = flowerPetalRef.current;
    const centerMesh = flowerCenterRef.current;
    if (petalMesh && centerMesh && layout.flowers.length > 0) {
      let pIdx = 0;
      layout.flowers.forEach((fl, i) => {
        const s = fl.scale;
        const petalColor = palette.flowerColors[fl.colorIdx] ?? palette.flowerColors[0];
        const baseRot = i * 0.9;

        for (let k = 0; k < 4; k++) {
          const a = baseRot + (k / 4) * Math.PI * 2;
          dummy.position.set(
            fl.x + Math.cos(a) * 0.052 * s,
            fl.y + 0.06 * s,
            fl.z + Math.sin(a) * 0.052 * s
          );
          dummy.rotation.set(0, a, 0);
          dummy.scale.set(s, s * 0.52, s);
          dummy.updateMatrix();
          petalMesh.setMatrixAt(pIdx, dummy.matrix);

          color.set(petalColor);
          petalMesh.setColorAt(pIdx, color);
          pIdx++;
        }

        dummy.position.set(fl.x, fl.y + 0.075 * s, fl.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        centerMesh.setMatrixAt(i, dummy.matrix);

        color.set(i % 2 === 0 ? '#FFE278' : '#FFF4B2');
        centerMesh.setColorAt(i, color);
      });
      petalMesh.instanceMatrix.needsUpdate = true;
      if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
      petalMesh.computeBoundingSphere();

      centerMesh.instanceMatrix.needsUpdate = true;
      if (centerMesh.instanceColor) centerMesh.instanceColor.needsUpdate = true;
      centerMesh.computeBoundingSphere();
    }

    // 6. Smooth pebbles / rocks (1 InstancedMesh)
    const rockMesh = rockRef.current;
    if (rockMesh && layout.rocks.length > 0) {
      layout.rocks.forEach((rock, i) => {
        const s = rock.scale;
        dummy.position.set(rock.x, rock.y + 0.09 * s, rock.z);
        dummy.rotation.set(0.08 * (i % 3), rock.rotY, -0.06 * ((i + 1) % 3));
        dummy.scale.set(1.16 * s, 0.64 * s, 0.94 * s);
        dummy.updateMatrix();
        rockMesh.setMatrixAt(i, dummy.matrix);

        color.set(palette.rock);
        color.offsetHSL(0, 0, ((i % 4) - 1.5) * 0.03);
        rockMesh.setColorAt(i, color);
      });
      rockMesh.instanceMatrix.needsUpdate = true;
      if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
      rockMesh.computeBoundingSphere();
    }

    // 7. Pastel beach shells (1 InstancedMesh, seated flush on sand top at y = -0.15)
    const shellMesh = shellRef.current;
    if (shellMesh && layout.shells.length > 0) {
      layout.shells.forEach((sh, i) => {
        const s = sh.scale;
        dummy.position.set(sh.x, sh.y + 0.018 * s, sh.z);
        dummy.rotation.set(0.82, sh.rotY, 0.18);
        dummy.scale.set(1.08 * s, 0.85 * s, 0.62 * s);
        dummy.updateMatrix();
        shellMesh.setMatrixAt(i, dummy.matrix);

        color.set(SHELL_PASTEL_COLORS[i % SHELL_PASTEL_COLORS.length]);
        shellMesh.setColorAt(i, color);
      });
      shellMesh.instanceMatrix.needsUpdate = true;
      if (shellMesh.instanceColor) shellMesh.instanceColor.needsUpdate = true;
      shellMesh.computeBoundingSphere();
    }
  }, [layout, palette, puffyTrees, pineTrees]);

  return (
    <group>
      {layout.trees.length > 0 && (
        <instancedMesh
          ref={trunkRef}
          args={[undefined, undefined, layout.trees.length]}
          frustumCulled={false}
        >
          <cylinderGeometry args={[0.12, 0.19, 1.0, 8]} />
          <meshStandardMaterial color="#ffffff" roughness={0.46} />
        </instancedMesh>
      )}

      {puffyTrees.length > 0 && (
        <instancedMesh
          ref={puffyCrownRef}
          args={[undefined, undefined, puffyTrees.length * 3]}
          frustumCulled={false}
        >
          <sphereGeometry args={[0.52, 12, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.34} />
        </instancedMesh>
      )}

      {pineTrees.length > 0 && (
        <instancedMesh
          ref={pineCrownRef}
          args={[undefined, undefined, pineTrees.length * 3]}
          frustumCulled={false}
        >
          <coneGeometry args={[0.56, 0.78, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.34} />
        </instancedMesh>
      )}

      {layout.flowers.length > 0 && (
        <>
          <instancedMesh
            ref={flowerPetalRef}
            args={[undefined, undefined, layout.flowers.length * 4]}
            frustumCulled={false}
          >
            <sphereGeometry args={[0.044, 7, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </instancedMesh>
          <instancedMesh
            ref={flowerCenterRef}
            args={[undefined, undefined, layout.flowers.length]}
            frustumCulled={false}
          >
            <sphereGeometry args={[0.036, 7, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.26} />
          </instancedMesh>
        </>
      )}

      {layout.rocks.length > 0 && (
        <instancedMesh
          ref={rockRef}
          args={[undefined, undefined, layout.rocks.length]}
          frustumCulled={false}
        >
          <dodecahedronGeometry args={[0.25, 1]} />
          <meshStandardMaterial color="#ffffff" roughness={0.48} />
        </instancedMesh>
      )}

      {layout.shells.length > 0 && (
        <instancedMesh
          ref={shellRef}
          args={[undefined, undefined, layout.shells.length]}
          frustumCulled={false}
        >
          <coneGeometry args={[0.095, 0.16, 7]} />
          <meshStandardMaterial color="#ffffff" roughness={0.28} />
        </instancedMesh>
      )}
    </group>
  );
}

/* ───────────────────────── MOORED PASTEL SAILBOAT ───────────────────────── */

function MysterySailboat({
  position,
  baseYaw,
  accentColor,
  sailStripeColor,
  foamColor,
  onTap,
}: {
  position: [number, number, number];
  baseYaw: number;
  accentColor: string;
  sailStripeColor: string;
  foamColor: string;
  onTap: () => void;
}) {
  const boatRef = useRef<THREE.Group>(null);
  const pennantRef = useRef<THREE.Group>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const rockBoostRef = useRef(0);
  const drag = useMemo(() => createDragChecker(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const boat = boatRef.current;
    if (!boat) return;

    if (rockBoostRef.current > 0) {
      rockBoostRef.current = Math.max(0, rockBoostRef.current - delta * 0.9);
    }
    const boost = rockBoostRef.current;

    boat.position.y =
      position[1] + Math.sin(t * 1.5) * 0.035 + Math.sin(boost * Math.PI * 2) * 0.045;
    boat.rotation.z = Math.sin(t * 1.25 + 0.4) * 0.075 + Math.sin(boost * Math.PI * 3) * 0.14;
    boat.rotation.x = Math.cos(t * 1.05) * 0.045;
    boat.rotation.y = baseYaw + Math.sin(t * 0.55) * 0.06;

    if (pennantRef.current) {
      pennantRef.current.rotation.y = Math.sin(t * 4.6) * 0.26;
    }
    if (foamRef.current) {
      const s = 1 + Math.sin(t * 1.7) * 0.045;
      foamRef.current.scale.set(0.84 * s, 1.34 * s, 1);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    rockBoostRef.current = 1;
    onTap();
  };

  return (
    <group>
      {/* Water ripple ring under moored sailboat */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, baseYaw]}
        position={[position[0], -0.402, position[2]]}
        scale={[0.84, 1.34, 1]}
      >
        <ringGeometry args={[0.42, 0.56, 20]} />
        <meshBasicMaterial color={foamColor} transparent opacity={0.64} depthWrite={false} />
      </mesh>

      <group
        ref={boatRef}
        position={position}
        rotation={[0, baseYaw, 0]}
        onPointerDown={drag.onPointerDown}
        onClick={handleClick}
      >
        {/* Cream rounded lower hull */}
        <mesh position={[0, 0.02, 0]} scale={[0.92, 0.58, 1.65]}>
          <sphereGeometry args={[0.32, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58]} />
          <meshStandardMaterial color="#FFF9F0" roughness={0.34} />
        </mesh>
        {/* Pastel hull accent stripe */}
        <mesh position={[0, 0.045, 0]} scale={[0.94, 0.22, 1.66]}>
          <cylinderGeometry args={[0.315, 0.285, 0.42, 14]} />
          <meshStandardMaterial color={accentColor} roughness={0.32} />
        </mesh>
        {/* Warm honey-wood deck & seat */}
        <mesh position={[0, 0.095, 0]} scale={[0.88, 1, 1.56]}>
          <cylinderGeometry args={[0.295, 0.295, 0.04, 14]} />
          <meshStandardMaterial color="#E5BE98" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.135, -0.14]}>
          <boxGeometry args={[0.38, 0.04, 0.14]} />
          <meshStandardMaterial color="#D4A47C" roughness={0.44} />
        </mesh>
        {/* Curved white gunwale trim */}
        <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.92, 1.62, 1]}>
          <torusGeometry args={[0.295, 0.028, 8, 18]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>
        {/* Wooden mast & boom */}
        <mesh position={[0, 0.58, 0.04]}>
          <cylinderGeometry args={[0.022, 0.028, 0.96, 8]} />
          <meshStandardMaterial color="#C89872" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.28, -0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.46, 6]} />
          <meshStandardMaterial color="#C89872" roughness={0.44} />
        </mesh>
        {/* Main cream sail with biome accent band */}
        <mesh position={[0.015, 0.62, -0.13]} rotation={[0, 0.12, 0]} scale={[0.2, 1.0, 0.72]}>
          <coneGeometry args={[0.36, 0.72, 4]} />
          <meshStandardMaterial color="#FFFDF7" roughness={0.3} />
        </mesh>
        <mesh position={[0.022, 0.44, -0.13]} rotation={[0, 0.12, 0]} scale={[0.24, 0.22, 0.76]}>
          <cylinderGeometry args={[0.28, 0.34, 0.42, 4]} />
          <meshStandardMaterial color={sailStripeColor} roughness={0.32} />
        </mesh>
        {/* Front jib sail */}
        <mesh position={[-0.01, 0.46, 0.23]} rotation={[0.18, -0.1, 0]} scale={[0.16, 0.85, 0.56]}>
          <coneGeometry args={[0.24, 0.52, 4]} />
          <meshStandardMaterial color="#FFEAF2" roughness={0.3} />
        </mesh>
        {/* Fluttering masthead pennant */}
        <group ref={pennantRef} position={[0, 1.03, 0.04]}>
          <mesh position={[0, 0, -0.095]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.35, 1, 0.42]}>
            <coneGeometry args={[0.085, 0.2, 4]} />
            <meshStandardMaterial color={accentColor} roughness={0.28} />
          </mesh>
        </group>
        {/* Generous invisible mobile tap target */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[0.96, 1.25, 1.38]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ───────────────────────── MYSTERY PIER FISHING BOBBER ───────────────────────── */

function MysteryFishingBobber({
  phase,
  rodAnchor,
  bobberPos,
  foamColor,
}: {
  phase: FishingPhase;
  rodAnchor: THREE.Vector3;
  bobberPos: [number, number, number];
  foamColor: string;
}) {
  const bobberRef = useRef<THREE.Group>(null);
  const rippleOuterRef = useRef<THREE.Mesh>(null);
  const rippleInnerRef = useRef<THREE.Mesh>(null);
  const lineRef = useRef<THREE.Mesh>(null);

  const tmpTop = useMemo(() => new THREE.Vector3(), []);
  const tmpMid = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    let y = bobberPos[1];
    let tiltZ = Math.sin(t * 2.4) * 0.12;

    if (phase === 'biting') {
      const dip = Math.abs(Math.sin(t * 14));
      y = bobberPos[1] - 0.12 - dip * 0.07;
      tiltZ = Math.sin(t * 18) * 0.35;
    } else if (phase === 'casting') {
      y = bobberPos[1] + Math.abs(Math.sin(t * 5)) * 0.22;
    } else if (phase === 'caught') {
      y = bobberPos[1] + 0.34 + Math.sin(t * 6) * 0.06;
    } else {
      y = bobberPos[1] + Math.sin(t * 2.6) * 0.032;
    }

    if (bobberRef.current) {
      bobberRef.current.position.set(bobberPos[0], y, bobberPos[2]);
      bobberRef.current.rotation.z = tiltZ;
    }

    if (lineRef.current) {
      tmpTop.set(bobberPos[0], y + 0.13, bobberPos[2]);
      tmpMid.copy(rodAnchor).add(tmpTop).multiplyScalar(0.5);
      tmpDir.copy(tmpTop).sub(rodAnchor);
      const len = Math.max(0.05, tmpDir.length());
      tmpDir.normalize();
      tmpQuat.setFromUnitVectors(upAxis, tmpDir);
      lineRef.current.position.copy(tmpMid);
      lineRef.current.quaternion.copy(tmpQuat);
      lineRef.current.scale.set(1, len, 1);
    }

    const rippleSpeed = phase === 'biting' ? 2.4 : 0.95;
    if (rippleOuterRef.current) {
      const p1 = (t * rippleSpeed) % 1;
      const s1 = 0.45 + p1 * (phase === 'biting' ? 2.3 : 1.55);
      rippleOuterRef.current.scale.set(s1, s1, 1);
      (rippleOuterRef.current.material as THREE.MeshBasicMaterial).opacity =
        (1 - p1) * (phase === 'biting' ? 0.92 : 0.65);
    }
    if (rippleInnerRef.current) {
      const p2 = (t * rippleSpeed + 0.5) % 1;
      const s2 = 0.45 + p2 * (phase === 'biting' ? 2.1 : 1.45);
      rippleInnerRef.current.scale.set(s2, s2, 1);
      (rippleInnerRef.current.material as THREE.MeshBasicMaterial).opacity =
        (1 - p2) * (phase === 'biting' ? 0.85 : 0.55);
    }
  });

  return (
    <group>
      <mesh ref={lineRef}>
        <cylinderGeometry args={[0.006, 0.006, 1, 5]} />
        <meshBasicMaterial color="#FFFDF9" transparent opacity={0.78} />
      </mesh>

      <group ref={bobberRef} position={bobberPos}>
        <mesh position={[0, 0.01, 0]}>
          <sphereGeometry args={[0.105, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#FF688A" roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <sphereGeometry args={[0.105, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.115, 0]}>
          <cylinderGeometry args={[0.014, 0.016, 0.055, 6]} />
          <meshStandardMaterial color="#FFE17A" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.145, 0]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#FF688A" roughness={0.24} />
        </mesh>
      </group>

      <mesh
        ref={rippleOuterRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[bobberPos[0], -0.395, bobberPos[2]]}
      >
        <ringGeometry args={[0.18, 0.24, 24]} />
        <meshBasicMaterial color={foamColor} transparent opacity={0.7} depthWrite={false} />
      </mesh>
      <mesh
        ref={rippleInnerRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[bobberPos[0], -0.394, bobberPos[2]]}
      >
        <ringGeometry args={[0.12, 0.17, 24]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── RARE MYSTERY FORAGE NODE ───────────────────────── */

function MysteryForageNode({
  idx,
  position,
  accentColor,
  onForage,
}: {
  idx: number;
  position: [number, number, number];
  accentColor: string;
  onForage: (idx: number) => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const pickupRef = useRef<THREE.Group>(null);
  const sparkleRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const phase = idx * 1.85;
    if (pickupRef.current) {
      pickupRef.current.position.y = 0.2 + Math.sin(t * 2.8 + phase) * 0.055;
      pickupRef.current.rotation.y = t * 1.2 + phase;
    }
    if (sparkleRef.current) {
      sparkleRef.current.position.y = 0.52 + Math.sin(t * 3.6 + phase) * 0.06;
      sparkleRef.current.rotation.y = -t * 2.4 + phase;
      const s = 0.85 + Math.sin(t * 4.8 + phase) * 0.22;
      sparkleRef.current.scale.setScalar(s);
    }
    if (haloRef.current) {
      const s = 0.92 + Math.sin(t * 2.5 + phase) * 0.14;
      haloRef.current.scale.set(s, s, 1);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    onForage(idx);
  };

  const variant = idx % 3;

  return (
    <group position={position} onPointerDown={drag.onPointerDown} onClick={handleClick}>
      {/* Glowing pastel ground halo */}
      <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.18, 0.29, 20]} />
        <meshBasicMaterial color="#FFF2A8" transparent opacity={0.74} depthWrite={false} />
      </mesh>

      {/* Bobbing Rare Mystery Collectible */}
      <group ref={pickupRef} position={[0, 0.2, 0]}>
        {variant === 0 && (
          <group>
            {/* Glowing Pastel Star-Crystal Cluster */}
            <mesh position={[0, 0.04, 0]}>
              <octahedronGeometry args={[0.13, 0]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={0.48}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[-0.08, -0.02, 0.04]} rotation={[0.2, 0, 0.35]}>
              <octahedronGeometry args={[0.075, 0]} />
              <meshStandardMaterial
                color="#FFF3B0"
                emissive="#FFE17D"
                emissiveIntensity={0.45}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0.085, -0.01, -0.03]} rotation={[-0.2, 0, -0.35]}>
              <octahedronGeometry args={[0.072, 0]} />
              <meshStandardMaterial
                color="#B8F0FF"
                emissive="#88E4FF"
                emissiveIntensity={0.42}
                roughness={0.22}
              />
            </mesh>
          </group>
        )}

        {variant === 1 && (
          <group>
            {/* Iridescent Pastel Pearl Shell */}
            <mesh position={[0, -0.03, 0]} rotation={[0.35, 0, 0]} scale={[1.15, 0.42, 1.05]}>
              <sphereGeometry args={[0.13, 12, 8]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={0.28}
                roughness={0.24}
              />
            </mesh>
            <mesh position={[0, 0.045, 0.01]}>
              <sphereGeometry args={[0.082, 12, 10]} />
              <meshStandardMaterial
                color="#FFFDF8"
                emissive="#FFE8F8"
                emissiveIntensity={0.55}
                roughness={0.14}
              />
            </mesh>
          </group>
        )}

        {variant === 2 && (
          <group>
            {/* Glowing Pastel Lantern Mushroom */}
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.042, 0.056, 0.14, 8]} />
              <meshStandardMaterial color="#FFF7EA" roughness={0.34} />
            </mesh>
            <mesh position={[0, 0.05, 0]} scale={[1.15, 0.72, 1.15]}>
              <sphereGeometry args={[0.125, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={0.38}
                roughness={0.24}
              />
            </mesh>
            <mesh position={[0.05, 0.09, 0.05]}>
              <sphereGeometry args={[0.025, 8, 8]} />
              <meshBasicMaterial color="#FFFDF9" />
            </mesh>
            <mesh position={[-0.06, 0.08, -0.03]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#FFFDF9" />
            </mesh>
          </group>
        )}
      </group>

      {/* Floating Golden Sparkle Beacon */}
      <mesh ref={sparkleRef} position={[0, 0.52, 0]}>
        <octahedronGeometry args={[0.075, 0]} />
        <meshStandardMaterial
          color="#FFF2A0"
          emissive="#FFD858"
          emissiveIntensity={0.9}
          roughness={0.18}
        />
      </mesh>

      {/* Generous invisible mobile tap target */}
      <mesh position={[0, 0.28, 0]}>
        <sphereGeometry args={[0.52, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── HIDDEN PASTEL TREASURE CHEST ───────────────────────── */

function MysteryTreasureChest({
  position,
  opened,
  accentColor,
  onOpen,
}: {
  position: [number, number, number];
  opened: boolean;
  accentColor: string;
  onOpen: () => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const chestBodyRef = useRef<THREE.Group>(null);
  const lidPivotRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  // Face gently inward toward the island clearing so the golden clasp is clearly visible
  const faceYaw = useMemo(
    () => Math.atan2(-position[0], -position[2]),
    [position]
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Smoothly hinge lid open when chestOpened becomes true
    if (lidPivotRef.current) {
      const targetAngle = opened ? -Math.PI * 0.58 : 0;
      lidPivotRef.current.rotation.x +=
        (targetAngle - lidPivotRef.current.rotation.x) * Math.min(1, delta * 7.5);
    }

    // Subtle inviting pulse when closed
    if (chestBodyRef.current) {
      if (!opened) {
        const bounce = Math.max(0, Math.sin(t * 2.6)) * 0.03;
        chestBodyRef.current.position.y = bounce;
      } else {
        chestBodyRef.current.position.y += (0 - chestBodyRef.current.position.y) * Math.min(1, delta * 8);
      }
    }

    // Floating golden sparkle beacon when unopened
    if (beaconRef.current) {
      beaconRef.current.visible = !opened;
      if (!opened) {
        beaconRef.current.position.y = 0.86 + Math.sin(t * 3.4) * 0.09;
        beaconRef.current.rotation.y = t * 2.1;
        const s = 0.9 + Math.sin(t * 4.5) * 0.2;
        beaconRef.current.scale.setScalar(s);
      }
    }

    if (haloRef.current) {
      haloRef.current.visible = !opened;
      if (!opened) {
        const s = 0.95 + Math.sin(t * 2.3) * 0.14;
        haloRef.current.scale.set(s, s, 1);
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    onOpen();
  };

  return (
    <group
      position={position}
      rotation={[0, faceYaw, 0]}
      onPointerDown={drag.onPointerDown}
      onClick={handleClick}
    >
      {/* Soft shadow beneath chest */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <circleGeometry args={[0.46, 18]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.16} depthWrite={false} />
      </mesh>

      {/* Glowing golden ground halo when unopened */}
      <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]}>
        <ringGeometry args={[0.42, 0.56, 24]} />
        <meshBasicMaterial color="#FFE98A" transparent opacity={0.72} depthWrite={false} />
      </mesh>

      <group ref={chestBodyRef}>
        {/* Lower rounded honey-wood chest box */}
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.58, 0.3, 0.38]} />
          <meshStandardMaterial color="#E6B287" roughness={0.38} />
        </mesh>

        {/* Pastel accent trim straps */}
        {[-0.22, 0.22].map((xOff, i) => (
          <mesh key={`strap-${i}`} position={[xOff, 0.16, 0]}>
            <boxGeometry args={[0.065, 0.315, 0.4]} />
            <meshStandardMaterial color={accentColor} roughness={0.32} />
          </mesh>
        ))}

        {/* Golden corner trim rim along top edge of base */}
        <mesh position={[0, 0.305, 0]}>
          <boxGeometry args={[0.61, 0.04, 0.41]} />
          <meshStandardMaterial color="#FFD66B" roughness={0.24} metalness={0.22} />
        </mesh>

        {/* Golden treasure glow & gems inside when opened */}
        <mesh position={[0, 0.27, 0]}>
          <boxGeometry args={[0.48, 0.08, 0.28]} />
          <meshStandardMaterial
            color="#FFE478"
            emissive="#FFCF4D"
            emissiveIntensity={opened ? 0.85 : 0.1}
            roughness={0.22}
          />
        </mesh>
        {opened && (
          <group position={[0, 0.35, 0]}>
            <mesh position={[-0.1, 0, 0.02]}>
              <octahedronGeometry args={[0.068, 0]} />
              <meshStandardMaterial
                color="#FF9BC6"
                emissive="#FF7AB4"
                emissiveIntensity={0.6}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[0.08, 0.02, -0.02]}>
              <octahedronGeometry args={[0.072, 0]} />
              <meshStandardMaterial
                color="#9AE8FF"
                emissive="#72DBFF"
                emissiveIntensity={0.6}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[0, 0.04, 0.01]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshStandardMaterial
                color="#FFF5B8"
                emissive="#FFE169"
                emissiveIntensity={0.75}
                roughness={0.16}
              />
            </mesh>
          </group>
        )}

        {/* Hinged Arched Chest Lid (pivoted along back top edge z = -0.19) */}
        <group ref={lidPivotRef} position={[0, 0.31, -0.19]}>
          {/* Curved vaulted lid top */}
          <mesh position={[0, 0.02, 0.19]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.19, 0.19, 0.58, 14, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#EEBF96" roughness={0.36} />
          </mesh>
          {/* Pastel lid bands */}
          {[-0.22, 0.22].map((xOff, i) => (
            <mesh key={`lid-band-${i}`} position={[xOff, 0.02, 0.19]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.2, 0.2, 0.068, 14, 1, false, 0, Math.PI]} />
              <meshStandardMaterial color={accentColor} roughness={0.3} />
            </mesh>
          ))}
          {/* Cute Golden Heart-Lock Clasp on front of lid */}
          <mesh position={[0, -0.01, 0.39]}>
            <boxGeometry args={[0.11, 0.12, 0.045]} />
            <meshStandardMaterial color="#FFD66B" roughness={0.22} metalness={0.26} />
          </mesh>
          <mesh position={[0, -0.01, 0.415]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial
              color="#FFF4B8"
              emissive="#FFD152"
              emissiveIntensity={0.5}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Floating Golden Sparkle Beacon when Unopened */}
      <mesh ref={beaconRef} position={[0, 0.86, 0]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial
          color="#FFF3A6"
          emissive="#FFD654"
          emissiveIntensity={0.95}
          roughness={0.16}
        />
      </mesh>

      {/* Generous invisible mobile tap target */}
      <mesh position={[0, 0.38, 0]}>
        <boxGeometry args={[0.92, 0.92, 0.78]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── TAP-TO-WALK GROUND RIPPLE ───────────────────────── */

function MysteryWalkRipple({ x, z, nonce }: { x: number; z: number; nonce: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const ageRef = useRef(0);
  const lastNonce = useRef(nonce);

  useFrame((_, rawDelta) => {
    if (nonce !== lastNonce.current) {
      lastNonce.current = nonce;
      ageRef.current = 0;
    }
    const delta = Math.min(rawDelta, 0.05);
    ageRef.current += delta;
    const mesh = ringRef.current;
    if (!mesh) return;

    const duration = 0.75;
    if (ageRef.current > duration) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const p = ageRef.current / duration;
    const s = 0.45 + p * 0.95;
    mesh.scale.set(s, s, 1);
    const mat = mesh.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - p) * 0.85;
  });

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, z]}>
      <ringGeometry args={[0.24, 0.34, 24]} />
      <meshBasicMaterial color="#FFFDF9" transparent opacity={0.85} depthWrite={false} />
    </mesh>
  );
}
