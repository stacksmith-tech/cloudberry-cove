import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FurnitureItem } from '../types/game';

export interface FurnitureMeshProps {
  item: FurnitureItem;
  lampOn: boolean;
}

export function FurnitureMesh({ item, lampOn }: FurnitureMeshProps) {
  switch (item.style) {
    /* ───────────────────────────── RUGS ───────────────────────────── */
    case 'berry-rug':
      return <BerryRugMesh color={item.color} accentColor={item.accentColor} />;
    case 'star-rug':
      return <StarRugMesh color={item.color} accentColor={item.accentColor} />;
    case 'tatami-rug':
      return <TatamiRugMesh color={item.color} accentColor={item.accentColor} />;

    /* ───────────────────────────── BEDS ───────────────────────────── */
    case 'cloudberry-bed':
      return <CloudberryBedMesh color={item.color} accentColor={item.accentColor} />;
    case 'crescent-bed':
      return <CrescentBedMesh color={item.color} accentColor={item.accentColor} />;
    case 'matcha-futon':
      return <MatchaFutonMesh color={item.color} accentColor={item.accentColor} />;

    /* ───────────────────────── TABLES / DESKS ─────────────────────── */
    case 'cream-table':
      return <CreamTableMesh color={item.color} accentColor={item.accentColor} />;
    case 'star-desk':
      return <StarDeskMesh color={item.color} accentColor={item.accentColor} lampOn={lampOn} />;
    case 'matcha-table':
      return <MatchaTableMesh color={item.color} accentColor={item.accentColor} />;

    /* ──────────────────────────── SHELVES ─────────────────────────── */
    case 'berry-shelf':
      return <BerryShelfMesh color={item.color} accentColor={item.accentColor} />;
    case 'star-shelf':
      return <StarShelfMesh color={item.color} accentColor={item.accentColor} lampOn={lampOn} />;
    case 'tea-shelf':
      return <TeaShelfMesh color={item.color} accentColor={item.accentColor} />;

    /* ───────────────────────────── LAMPS ──────────────────────────── */
    case 'berry-lamp':
      return <BerryLampMesh color={item.color} accentColor={item.accentColor} lampOn={lampOn} />;
    case 'moon-lamp':
      return <MoonLampMesh color={item.color} accentColor={item.accentColor} lampOn={lampOn} />;
    case 'paper-lantern':
      return (
        <PaperLanternMesh color={item.color} accentColor={item.accentColor} lampOn={lampOn} />
      );

    /* ─────────────────────── PLANTS & BOUQUETS ────────────────────── */
    case 'potted-tulips':
      return <PottedTulipsMesh color={item.color} accentColor={item.accentColor} />;
    case 'bonsai-tree':
      return <BonsaiTreeMesh color={item.color} accentColor={item.accentColor} />;
    case 'berry-bouquet':
      return <BerryBouquetMesh color={item.color} accentColor={item.accentColor} />;

    /* ─────────────────────────── PLUSHIES ─────────────────────────── */
    case 'cloud-plushie':
      return <CloudPlushieMesh color={item.color} accentColor={item.accentColor} />;
    case 'lucky-cat':
    default:
      return <LuckyCatMesh color={item.color} accentColor={item.accentColor} />;
  }
}

/* =========================================================================
   RUGS (flat rounded pastel discs / rectangles, sitting cleanly at y = 0)
   ========================================================================= */

function BerryRugMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* Main soft pastel disc */}
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[1.08, 1.1, 0.022, 28]} />
        <meshStandardMaterial color={color} roughness={0.42} />
      </mesh>
      {/* Scalloped petal border puffs */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.07, 0.012, Math.sin(a) * 1.07]}>
            <cylinderGeometry args={[0.14, 0.145, 0.02, 10]} />
            <meshStandardMaterial color={accentColor} roughness={0.42} />
          </mesh>
        );
      })}
      {/* Inner cream medallion */}
      <mesh position={[0, 0.017, 0]}>
        <cylinderGeometry args={[0.76, 0.77, 0.016, 24]} />
        <meshStandardMaterial color="#FFF9F3" roughness={0.42} />
      </mesh>
      {/* Delicate berry accent ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.027, 0]}>
        <ringGeometry args={[0.84, 0.92, 28]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
    </group>
  );
}

function StarRugMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[1.1, 1.12, 0.022, 28]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.92, 1.02, 28]} />
        <meshStandardMaterial color={accentColor} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.016, 0]}>
        <cylinderGeometry args={[0.86, 0.86, 0.014, 24]} />
        <meshStandardMaterial color="#EAE3FF" roughness={0.4} />
      </mesh>
      {/* 4 twinkling golden diamond accents around the rug */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.64, 0.027, Math.sin(a) * 0.64]}
            rotation={[0, a, 0]}
          >
            <boxGeometry args={[0.14, 0.008, 0.14]} />
            <meshStandardMaterial color={accentColor} roughness={0.32} />
          </mesh>
        );
      })}
    </group>
  );
}

function TatamiRugMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* Brocade outer border */}
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[2.14, 0.024, 1.76]} />
        <meshStandardMaterial color={accentColor} roughness={0.44} />
      </mesh>
      {/* Woven tatami center mat */}
      <mesh position={[0, 0.016, 0]}>
        <boxGeometry args={[1.92, 0.022, 1.54]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      {/* Subtle tatami seam lines */}
      <mesh position={[0, 0.028, 0]}>
        <boxGeometry args={[0.022, 0.004, 1.54]} />
        <meshStandardMaterial color={accentColor} roughness={0.44} />
      </mesh>
      {[-0.48, 0.48].map((x, idx) => (
        <mesh key={idx} position={[x, 0.028, 0]}>
          <boxGeometry args={[0.014, 0.004, 1.5]} />
          <meshStandardMaterial color="#C8D6AC" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

/* =========================================================================
   BEDS (compact footprint <= 1.44 x 1.24 so all 90° rotations stay clear)
   ========================================================================= */

function CloudberryBedMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* 4 cute rounded wooden legs */}
      {[
        [-0.58, 0.1, -0.64],
        [0.58, 0.1, -0.64],
        [-0.58, 0.1, 0.64],
        [0.58, 0.1, 0.64],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.055, 0.065, 0.2, 10]} />
          <meshStandardMaterial color="#DFB895" roughness={0.38} />
        </mesh>
      ))}

      {/* Pastel bed frame */}
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[1.26, 0.18, 1.38]} />
        <meshStandardMaterial color="#FFF4E8" roughness={0.36} />
      </mesh>

      {/* Rounded arched headboard */}
      <mesh position={[0, 0.56, -0.64]}>
        <boxGeometry args={[1.26, 0.56, 0.11]} />
        <meshStandardMaterial color="#F2D2B6" roughness={0.36} />
      </mesh>
      <mesh
        position={[0, 0.84, -0.64]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[1, 1, 0.52]}
      >
        <cylinderGeometry args={[0.58, 0.58, 0.11, 18, 1, false, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#F2D2B6" roughness={0.36} />
      </mesh>
      {/* Cute berry finials on headboard posts */}
      {[-0.6, 0.6].map((x, idx) => (
        <mesh key={idx} position={[x, 0.89, -0.64]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color={accentColor} roughness={0.28} />
        </mesh>
      ))}

      {/* Low footboard */}
      <mesh position={[0, 0.37, 0.66]}>
        <boxGeometry args={[1.26, 0.22, 0.09]} />
        <meshStandardMaterial color="#F2D2B6" roughness={0.36} />
      </mesh>

      {/* Puffy cream mattress */}
      <mesh position={[0, 0.39, -0.01]}>
        <boxGeometry args={[1.16, 0.18, 1.24]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.4} />
      </mesh>

      {/* Cozy pastel berry blanket + folded cream top cuff */}
      <mesh position={[0, 0.45, 0.16]}>
        <boxGeometry args={[1.2, 0.16, 0.92]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.535, -0.26]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.075, 0.075, 1.2, 12]} />
        <meshStandardMaterial color="#FFF9F4" roughness={0.38} />
      </mesh>

      {/* Two fluffy pillows */}
      {[-0.28, 0.28].map((x, i) => (
        <mesh key={i} position={[x, 0.54, -0.44]} rotation={[0.18, 0, 0]} scale={[1.25, 0.55, 0.88]}>
          <sphereGeometry args={[0.2, 12, 10]} />
          <meshStandardMaterial color={i === 0 ? '#FFE7F0' : '#FFFDF9'} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function CrescentBedMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* Golden stub legs */}
      {[
        [-0.56, 0.09, -0.62],
        [0.56, 0.09, -0.62],
        [-0.56, 0.09, 0.62],
        [0.56, 0.09, 0.62],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.05, 0.05, 0.18, 10]} />
          <meshStandardMaterial color={accentColor} roughness={0.28} metalness={0.14} />
        </mesh>
      ))}

      {/* Starlight lavender base */}
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[1.24, 0.18, 1.36]} />
        <meshStandardMaterial color="#DCD4FF" roughness={0.34} />
      </mesh>

      {/* Crescent Moon Headboard Arc */}
      <group position={[0, 0.72, -0.63]}>
        <mesh rotation={[0, 0, 0.2]}>
          <torusGeometry args={[0.52, 0.085, 10, 22, Math.PI * 1.15]} />
          <meshStandardMaterial color={accentColor} roughness={0.26} metalness={0.12} />
        </mesh>
        {/* Soft moon pillow backdrop */}
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[1.18, 0.36, 0.08]} />
          <meshStandardMaterial color="#B9B0EE" roughness={0.36} />
        </mesh>
        {/* Dangling mini star charm */}
        <mesh position={[0.16, 0.36, 0.05]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial
            color="#FFF2A8"
            emissive="#FFE680"
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Mattress */}
      <mesh position={[0, 0.38, 0]}>
        <boxGeometry args={[1.14, 0.17, 1.22]} />
        <meshStandardMaterial color="#FBF8FF" roughness={0.38} />
      </mesh>

      {/* Quilted starlight duvet */}
      <mesh position={[0, 0.44, 0.16]}>
        <boxGeometry args={[1.18, 0.15, 0.9]} />
        <meshStandardMaterial color={color} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.525, -0.25]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 1.18, 12]} />
        <meshStandardMaterial color={accentColor} roughness={0.34} />
      </mesh>

      {/* Fluffy cloud pillow */}
      <group position={[0, 0.54, -0.44]}>
        <mesh scale={[1.45, 0.58, 0.85]}>
          <sphereGeometry args={[0.2, 12, 10]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.38} />
        </mesh>
        <mesh position={[-0.22, -0.01, 0.02]} scale={[0.9, 0.52, 0.78]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.38} />
        </mesh>
        <mesh position={[0.22, -0.01, 0.02]} scale={[0.9, 0.52, 0.78]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}

function MatchaFutonMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* Low honey-wood tatami platform */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[1.28, 0.12, 1.38]} />
        <meshStandardMaterial color="#D8B38C" roughness={0.42} />
      </mesh>
      {/* Thick cream futon pad */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[1.16, 0.14, 1.24]} />
        <meshStandardMaterial color="#FFFDF5" roughness={0.42} />
      </mesh>
      {/* Soft matcha blanket fold */}
      <mesh position={[0, 0.27, 0.14]}>
        <boxGeometry args={[1.18, 0.14, 0.92]} />
        <meshStandardMaterial color={color} roughness={0.42} />
      </mesh>
      {/* Cream folded border */}
      <mesh position={[0, 0.345, -0.28]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.065, 0.065, 1.18, 12]} />
        <meshStandardMaterial color="#F7EFE0" roughness={0.4} />
      </mesh>
      {/* Cylindrical bolster pillow */}
      <mesh position={[0, 0.34, -0.46]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.11, 0.11, 0.72, 14]} />
        <meshStandardMaterial color={accentColor} roughness={0.4} />
      </mesh>
      {/* Tiny decorative mochi cushion on top */}
      <mesh position={[0.28, 0.39, 0.25]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.15, 12, 10]} />
        <meshStandardMaterial color="#FFD0DC" roughness={0.38} />
      </mesh>
    </group>
  );
}

/* =========================================================================
   TABLES / DESKS
   ========================================================================= */

function CreamTableMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* 4 cute slightly angled pastel legs */}
      {[
        [-0.3, 0.22, -0.3],
        [0.3, 0.22, -0.3],
        [-0.3, 0.22, 0.3],
        [0.3, 0.22, 0.3],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.042, 0.032, 0.44, 10]} />
          <meshStandardMaterial color="#DFB895" roughness={0.38} />
        </mesh>
      ))}
      {/* Rounded tabletop */}
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.56, 0.54, 0.075, 22]} />
        <meshStandardMaterial color={color} roughness={0.32} />
      </mesh>
      {/* Scalloped rim ring */}
      <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.025, 8, 24]} />
        <meshStandardMaterial color={accentColor} roughness={0.32} />
      </mesh>

      {/* Cute Miniature Berry Teapot */}
      <group position={[-0.14, 0.5, -0.06]}>
        <mesh position={[0, 0.085, 0]} scale={[1.05, 0.9, 1.05]}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshStandardMaterial color={accentColor} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color="#FFE182" roughness={0.25} />
        </mesh>
        {/* Spout & handle */}
        <mesh position={[0.1, 0.1, 0]} rotation={[0, 0, -0.75]}>
          <cylinderGeometry args={[0.018, 0.028, 0.09, 8]} />
          <meshStandardMaterial color={accentColor} roughness={0.28} />
        </mesh>
        <mesh position={[-0.1, 0.09, 0]}>
          <torusGeometry args={[0.05, 0.014, 8, 12]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.28} />
        </mesh>
      </group>

      {/* Two miniature cream teacups */}
      {[
        [0.16, 0.54, 0.06],
        [0.06, 0.54, 0.22],
      ].map((pos, i) => (
        <group key={i} position={pos as [number, number, number]}>
          <mesh position={[0, -0.035, 0]}>
            <cylinderGeometry args={[0.075, 0.06, 0.014, 12]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.28} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.048, 0.038, 0.068, 10]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.26} />
          </mesh>
        </group>
      ))}

      {/* Tiny berry tart plate */}
      <group position={[-0.16, 0.51, 0.19]}>
        <mesh>
          <cylinderGeometry args={[0.11, 0.09, 0.018, 12]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[0.065, 0.072, 0.04, 10]} />
          <meshStandardMaterial color="#F4C78D" roughness={0.36} />
        </mesh>
        <mesh position={[0, 0.055, 0]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial color="#E65D8D" roughness={0.26} />
        </mesh>
      </group>
    </group>
  );
}

function StarDeskMesh({
  color,
  accentColor,
  lampOn,
}: {
  color: string;
  accentColor: string;
  lampOn: boolean;
}) {
  return (
    <group>
      {/* 4 sleek desk legs */}
      {[
        [-0.44, 0.27, -0.26],
        [0.44, 0.27, -0.26],
        [-0.44, 0.27, 0.26],
        [0.44, 0.27, 0.26],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.038, 0.03, 0.54, 10]} />
          <meshStandardMaterial color="#E7DDF8" roughness={0.34} />
        </mesh>
      ))}
      {/* Desk drawer body & tabletop */}
      <mesh position={[0, 0.51, 0]}>
        <boxGeometry args={[0.98, 0.13, 0.62]} />
        <meshStandardMaterial color={color} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.59, 0]}>
        <boxGeometry args={[1.06, 0.055, 0.68]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
      </mesh>
      {/* Star drawer pull */}
      <mesh position={[0, 0.51, 0.33]}>
        <sphereGeometry args={[0.032, 8, 8]} />
        <meshStandardMaterial color={accentColor} roughness={0.25} />
      </mesh>

      {/* Open pastel notebook on desk */}
      <group position={[-0.14, 0.635, 0.05]} rotation={[0, 0.18, 0]}>
        <mesh>
          <boxGeometry args={[0.32, 0.025, 0.24]} />
          <meshStandardMaterial color={accentColor} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.018, 0]}>
          <boxGeometry args={[0.29, 0.015, 0.21]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.36} />
        </mesh>
      </group>

      {/* Miniature glowing star desk lamp */}
      <group position={[0.32, 0.62, -0.14]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.08, 0.09, 0.04, 12]} />
          <meshStandardMaterial color="#FFF3C4" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.2, 8]} />
          <meshStandardMaterial color="#E2C88A" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.27, 0]}>
          <octahedronGeometry args={[0.095, 0]} />
          <meshStandardMaterial
            color={lampOn ? '#FFF4B8' : '#E8E0F0'}
            emissive={lampOn ? '#FFE07A' : '#000000'}
            emissiveIntensity={lampOn ? 0.72 : 0}
            roughness={0.24}
          />
        </mesh>
      </group>
    </group>
  );
}

function MatchaTableMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* Low chabudai legs */}
      {[
        [-0.36, 0.16, -0.26],
        [0.36, 0.16, -0.26],
        [-0.36, 0.16, 0.26],
        [0.36, 0.16, 0.26],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <boxGeometry args={[0.07, 0.32, 0.07]} />
          <meshStandardMaterial color="#B58D68" roughness={0.42} />
        </mesh>
      ))}
      {/* Warm wood tabletop */}
      <mesh position={[0, 0.34, 0]}>
        <boxGeometry args={[0.98, 0.07, 0.76]} />
        <meshStandardMaterial color={color} roughness={0.36} />
      </mesh>
      {/* Matcha ceramic teapot */}
      <group position={[-0.2, 0.39, -0.06]}>
        <mesh position={[0, 0.075, 0]} scale={[1.08, 0.85, 1.08]}>
          <sphereGeometry args={[0.095, 12, 10]} />
          <meshStandardMaterial color={accentColor} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshStandardMaterial color="#FFFDF5" roughness={0.26} />
        </mesh>
      </group>
      {/* Two ceramic cups */}
      <mesh position={[0.14, 0.415, -0.1]}>
        <cylinderGeometry args={[0.048, 0.04, 0.075, 10]} />
        <meshStandardMaterial color="#FFFBF0" roughness={0.28} />
      </mesh>
      <mesh position={[0.24, 0.415, 0.08]}>
        <cylinderGeometry args={[0.048, 0.04, 0.075, 10]} />
        <meshStandardMaterial color="#FFFBF0" roughness={0.28} />
      </mesh>
      {/* Dango mochi plate */}
      <group position={[-0.08, 0.39, 0.18]}>
        <mesh>
          <boxGeometry args={[0.24, 0.02, 0.14]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>
        {[
          [-0.065, 0.032, 0, '#FFB7CD'],
          [0, 0.032, 0, '#FFFDF5'],
          [0.065, 0.032, 0, '#9DD18B'],
        ].map(([x, y, z, col], i) => (
          <mesh key={i} position={[x as number, y as number, z as number]}>
            <sphereGeometry args={[0.034, 8, 8]} />
            <meshStandardMaterial color={col as string} roughness={0.32} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* =========================================================================
   SHELVES (width <= 0.94, depth <= 0.4, height ~1.16 so fits cleanly under
   bay window and never clips back wall at any rotation)
   ========================================================================= */

function BerryShelfMesh({ color, accentColor }: { color: string; accentColor: string }) {
  const bookColors = ['#FF9BBF', '#9AD9FF', '#FFE182', '#B7E6C4', '#D7B9FF'];
  return (
    <group>
      {/* Back panel */}
      <mesh position={[0, 0.58, -0.16]}>
        <boxGeometry args={[0.9, 1.12, 0.04]} />
        <meshStandardMaterial color="#FFF7F2" roughness={0.36} />
      </mesh>
      {/* Side panels */}
      {[-0.44, 0.44].map((x, idx) => (
        <mesh key={idx} position={[x, 0.58, 0]}>
          <boxGeometry args={[0.06, 1.14, 0.36]} />
          <meshStandardMaterial color={color} roughness={0.34} />
        </mesh>
      ))}
      {/* 4 horizontal shelves */}
      {[0.06, 0.42, 0.78, 1.13].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <boxGeometry args={[0.94, 0.055, 0.38]} />
          <meshStandardMaterial color={idx === 3 ? accentColor : color} roughness={0.34} />
        </mesh>
      ))}
      {/* Miniature colorful books on middle shelf */}
      {bookColors.map((bCol, i) => (
        <mesh
          key={i}
          position={[-0.28 + i * 0.11, 0.56, 0.01]}
          rotation={[0, 0, i === 4 ? -0.18 : 0]}
        >
          <boxGeometry args={[0.075, 0.22 + (i % 2) * 0.04, 0.2]} />
          <meshStandardMaterial color={bCol} roughness={0.34} />
        </mesh>
      ))}
      {/* Bottom shelf books + jam jar */}
      {['#B7E6C4', '#FFAECC', '#9ED7FF'].map((bCol, i) => (
        <mesh key={i} position={[0.14 + i * 0.095, 0.2, 0.02]}>
          <boxGeometry args={[0.07, 0.22, 0.2]} />
          <meshStandardMaterial color={bCol} roughness={0.34} />
        </mesh>
      ))}
      <group position={[-0.22, 0.17, 0.02]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.07, 0.15, 10]} />
          <meshStandardMaterial color="#FF96B9" roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.085, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.03, 10]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>
      </group>
      {/* Top shelf cozy jars & tiny plant */}
      <mesh position={[-0.24, 0.9, 0.02]}>
        <cylinderGeometry args={[0.065, 0.055, 0.17, 10]} />
        <meshStandardMaterial color="#FFE599" roughness={0.28} />
      </mesh>
      <group position={[0.2, 0.87, 0.02]}>
        <mesh>
          <cylinderGeometry args={[0.065, 0.05, 0.11, 10]} />
          <meshStandardMaterial color="#E5A98C" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <sphereGeometry args={[0.085, 10, 10]} />
          <meshStandardMaterial color="#90D9A3" roughness={0.34} />
        </mesh>
      </group>
    </group>
  );
}

function StarShelfMesh({
  color,
  accentColor,
  lampOn,
}: {
  color: string;
  accentColor: string;
  lampOn: boolean;
}) {
  return (
    <group>
      <mesh position={[0, 0.58, -0.16]}>
        <boxGeometry args={[0.9, 1.12, 0.04]} />
        <meshStandardMaterial color="#F2EEFF" roughness={0.34} />
      </mesh>
      {[-0.44, 0.44].map((x, idx) => (
        <mesh key={idx} position={[x, 0.58, 0]}>
          <boxGeometry args={[0.06, 1.14, 0.36]} />
          <meshStandardMaterial color={color} roughness={0.34} />
        </mesh>
      ))}
      {[0.06, 0.42, 0.78, 1.13].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <boxGeometry args={[0.94, 0.055, 0.38]} />
          <meshStandardMaterial color={idx === 3 ? accentColor : color} roughness={0.32} />
        </mesh>
      ))}
      {/* Golden star finial on top */}
      <mesh position={[0, 1.24, 0]}>
        <octahedronGeometry args={[0.08, 0]} />
        <meshStandardMaterial color="#FFE280" roughness={0.25} />
      </mesh>
      {/* Glowing starlight jar on upper shelf */}
      <mesh position={[0.18, 0.9, 0.02]}>
        <cylinderGeometry args={[0.065, 0.065, 0.15, 10]} />
        <meshStandardMaterial
          color="#FFF5C2"
          emissive="#FFE17D"
          emissiveIntensity={lampOn ? 0.65 : 0.15}
          roughness={0.22}
        />
      </mesh>
      {/* Story books */}
      {['#B49DF8', '#90D0FF', '#FFD88A', '#F7A8D0'].map((bCol, i) => (
        <mesh key={i} position={[-0.28 + i * 0.11, 0.56, 0.02]}>
          <boxGeometry args={[0.08, 0.23, 0.2]} />
          <meshStandardMaterial color={bCol} roughness={0.34} />
        </mesh>
      ))}
      {/* Pastel trinket box on bottom shelf */}
      <mesh position={[-0.12, 0.17, 0.02]}>
        <boxGeometry args={[0.3, 0.15, 0.22]} />
        <meshStandardMaterial color={accentColor} roughness={0.32} />
      </mesh>
    </group>
  );
}

function TeaShelfMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      <mesh position={[0, 0.58, -0.16]}>
        <boxGeometry args={[0.9, 1.12, 0.04]} />
        <meshStandardMaterial color="#F8F1E3" roughness={0.4} />
      </mesh>
      {[-0.44, 0.44].map((x, idx) => (
        <mesh key={idx} position={[x, 0.58, 0]}>
          <boxGeometry args={[0.06, 1.14, 0.36]} />
          <meshStandardMaterial color={color} roughness={0.38} />
        </mesh>
      ))}
      {[0.06, 0.42, 0.78, 1.13].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <boxGeometry args={[0.94, 0.055, 0.38]} />
          <meshStandardMaterial color={color} roughness={0.38} />
        </mesh>
      ))}
      {/* Matcha tea tins on upper shelf */}
      {[
        [-0.24, '#88C486'],
        [-0.06, '#F4C6D2'],
        [0.12, '#FFE099'],
      ].map(([x, col], i) => (
        <mesh key={i} position={[x as number, 0.9, 0.02]}>
          <cylinderGeometry args={[0.06, 0.06, 0.16, 10]} />
          <meshStandardMaterial color={col as string} roughness={0.3} />
        </mesh>
      ))}
      {/* Teapot + stacked cups on middle shelf */}
      <mesh position={[-0.18, 0.54, 0.02]} scale={[1.1, 0.88, 1.1]}>
        <sphereGeometry args={[0.095, 10, 10]} />
        <meshStandardMaterial color={accentColor} roughness={0.28} />
      </mesh>
      <mesh position={[0.16, 0.5, 0.02]}>
        <cylinderGeometry args={[0.055, 0.048, 0.09, 10]} />
        <meshStandardMaterial color="#FFFDF5" roughness={0.28} />
      </mesh>
      <mesh position={[0.16, 0.59, 0.02]}>
        <cylinderGeometry args={[0.052, 0.045, 0.085, 10]} />
        <meshStandardMaterial color="#FFFDF5" roughness={0.28} />
      </mesh>
      {/* Woven basket on bottom shelf */}
      <mesh position={[0, 0.18, 0.02]}>
        <boxGeometry args={[0.56, 0.18, 0.24]} />
        <meshStandardMaterial color="#DEC29B" roughness={0.44} />
      </mesh>
    </group>
  );
}

/* =========================================================================
   LAMPS (glowing emissive shade when lampOn is true, dim cream when off!)
   ========================================================================= */

function BerryLampMesh({
  color,
  accentColor,
  lampOn,
}: {
  color: string;
  accentColor: string;
  lampOn: boolean;
}) {
  return (
    <group>
      {/* Weighted pastel base */}
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.21, 0.24, 0.07, 16]} />
        <meshStandardMaterial color={accentColor} roughness={0.32} />
      </mesh>
      {/* Slender floor stand */}
      <mesh position={[0, 0.64, 0]}>
        <cylinderGeometry args={[0.032, 0.042, 1.2, 10]} />
        <meshStandardMaterial color="#E6C6A6" roughness={0.34} />
      </mesh>
      {/* Inner glowing bulb */}
      <mesh position={[0, 1.18, 0]}>
        <sphereGeometry args={[0.095, 12, 12]} />
        <meshStandardMaterial
          color={lampOn ? '#FFF8D4' : '#DDD6CE'}
          emissive={lampOn ? '#FFDA7A' : '#000000'}
          emissiveIntensity={lampOn ? 1.15 : 0}
          roughness={0.22}
        />
      </mesh>
      {/* Scalloped pleated shade */}
      <mesh position={[0, 1.28, 0]}>
        <cylinderGeometry args={[0.16, 0.31, 0.34, 18]} />
        <meshStandardMaterial
          color={lampOn ? color : '#E8DCE0'}
          emissive={lampOn ? '#FFBE8F' : '#000000'}
          emissiveIntensity={lampOn ? 0.58 : 0}
          roughness={0.32}
        />
      </mesh>
      {/* Cute berry finial on top */}
      <mesh position={[0, 1.48, 0]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color={accentColor} roughness={0.28} />
      </mesh>
    </group>
  );
}

function MoonLampMesh({
  color,
  accentColor,
  lampOn,
}: {
  color: string;
  accentColor: string;
  lampOn: boolean;
}) {
  return (
    <group>
      {/* Base */}
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.2, 0.23, 0.07, 16]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      {/* Curved arched brass pole */}
      <mesh position={[-0.06, 0.64, 0]} rotation={[0, 0, -0.06]}>
        <cylinderGeometry args={[0.026, 0.034, 1.2, 10]} />
        <meshStandardMaterial color="#E7CA88" roughness={0.26} metalness={0.18} />
      </mesh>
      <mesh position={[0.05, 1.26, 0]} rotation={[0, 0, Math.PI * 0.25]}>
        <torusGeometry args={[0.16, 0.024, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#E7CA88" roughness={0.26} metalness={0.18} />
      </mesh>
      {/* Suspended glowing moon orb */}
      <mesh position={[0.18, 1.15, 0]}>
        <sphereGeometry args={[0.19, 16, 14]} />
        <meshStandardMaterial
          color={lampOn ? '#FFF6C8' : '#E2DCEB'}
          emissive={lampOn ? '#FFE07A' : '#000000'}
          emissiveIntensity={lampOn ? 0.85 : 0}
          roughness={0.24}
        />
      </mesh>
      {/* Tiny hanging star */}
      <mesh position={[0.18, 0.9, 0]}>
        <octahedronGeometry args={[0.048, 0]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={lampOn ? accentColor : '#000000'}
          emissiveIntensity={lampOn ? 0.4 : 0}
          roughness={0.26}
        />
      </mesh>
    </group>
  );
}

function PaperLanternMesh({
  color,
  accentColor,
  lampOn,
}: {
  color: string;
  accentColor: string;
  lampOn: boolean;
}) {
  return (
    <group>
      {/* 3 wooden tripod feet */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.14, 0.12, Math.sin(a) * 0.14]}
            rotation={[Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]}
          >
            <cylinderGeometry args={[0.024, 0.028, 0.26, 8]} />
            <meshStandardMaterial color="#B99068" roughness={0.42} />
          </mesh>
        );
      })}
      {/* Bottom ring */}
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.05, 16]} />
        <meshStandardMaterial color={accentColor} roughness={0.36} />
      </mesh>
      {/* Tall glowing shoji paper body */}
      <mesh position={[0, 0.68, 0]} scale={[1, 1.45, 1]}>
        <sphereGeometry args={[0.27, 16, 14]} />
        <meshStandardMaterial
          color={lampOn ? color : '#E8E3D8'}
          emissive={lampOn ? '#FFD890' : '#000000'}
          emissiveIntensity={lampOn ? 0.65 : 0}
          roughness={0.38}
        />
      </mesh>
      {/* Ribbed bamboo rings around lantern */}
      {[0.46, 0.68, 0.9].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[idx === 1 ? 0.272 : 0.245, 0.012, 6, 20]} />
          <meshStandardMaterial color="#C7A680" roughness={0.42} />
        </mesh>
      ))}
      {/* Top cap */}
      <mesh position={[0, 1.08, 0]}>
        <cylinderGeometry args={[0.14, 0.17, 0.05, 16]} />
        <meshStandardMaterial color={accentColor} roughness={0.36} />
      </mesh>
    </group>
  );
}

/* =========================================================================
   PLANTS & BOUQUETS
   ========================================================================= */

function PottedTulipsMesh({ color, accentColor }: { color: string; accentColor: string }) {
  const tulips: { pos: [number, number, number]; tilt: [number, number, number]; col: string }[] = [
    { pos: [0, 0.56, 0], tilt: [0.05, 0, 0.04], col: color },
    { pos: [-0.12, 0.5, 0.08], tilt: [0.22, 0, 0.24], col: '#FFC5A8' },
    { pos: [0.12, 0.52, -0.05], tilt: [-0.18, 0, -0.22], col: '#FFF2A8' },
  ];
  return (
    <group>
      {/* Terracotta / pastel ceramic pot */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.2, 0.14, 0.3, 14]} />
        <meshStandardMaterial color="#E6A486" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <cylinderGeometry args={[0.22, 0.21, 0.06, 14]} />
        <meshStandardMaterial color="#ECAFA0" roughness={0.38} />
      </mesh>
      {/* Soil mound */}
      <mesh position={[0, 0.31, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.17, 10, 8]} />
        <meshStandardMaterial color="#8A6C5A" roughness={0.45} />
      </mesh>
      {/* Lush green leaves */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.1, 0.42, Math.sin(a) * 0.1]}
            rotation={[Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55]}
            scale={[0.45, 1.35, 0.22]}
          >
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial color={accentColor} roughness={0.36} />
          </mesh>
        );
      })}
      {/* Stems & Tulip blooms */}
      {tulips.map((t, idx) => (
        <group key={idx}>
          <mesh position={[t.pos[0] * 0.5, 0.44, t.pos[2] * 0.5]} rotation={t.tilt}>
            <cylinderGeometry args={[0.016, 0.02, 0.28, 6]} />
            <meshStandardMaterial color="#6FB882" roughness={0.38} />
          </mesh>
          <mesh position={t.pos} rotation={t.tilt} scale={[0.85, 1.2, 0.85]}>
            <sphereGeometry args={[0.088, 10, 10]} />
            <meshStandardMaterial color={t.col} roughness={0.28} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BonsaiTreeMesh({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <group>
      {/* Shallow glazed ceramic bonsai dish */}
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.25, 0.21, 0.16, 16]} />
        <meshStandardMaterial color={accentColor} roughness={0.3} />
      </mesh>
      {/* Soft moss top */}
      <mesh position={[0, 0.17, 0]} scale={[1, 0.3, 1]}>
        <sphereGeometry args={[0.22, 12, 8]} />
        <meshStandardMaterial color="#96C988" roughness={0.42} />
      </mesh>
      {/* Sculpted curved miniature trunk */}
      <mesh position={[-0.03, 0.34, 0]} rotation={[0, 0, -0.22]}>
        <cylinderGeometry args={[0.045, 0.072, 0.34, 8]} />
        <meshStandardMaterial color="#9F7858" roughness={0.44} />
      </mesh>
      <mesh position={[0.06, 0.52, 0.02]} rotation={[0.1, 0, 0.32]}>
        <cylinderGeometry args={[0.032, 0.048, 0.24, 8]} />
        <meshStandardMaterial color="#9F7858" roughness={0.44} />
      </mesh>
      {/* Fluffy cloud-pruned foliage pads */}
      <mesh position={[0.05, 0.67, 0]} scale={[1.35, 0.72, 1.15]}>
        <sphereGeometry args={[0.19, 12, 10]} />
        <meshStandardMaterial color={color} roughness={0.36} />
      </mesh>
      <mesh position={[-0.16, 0.53, 0.06]} scale={[1.2, 0.65, 1.05]}>
        <sphereGeometry args={[0.14, 12, 10]} />
        <meshStandardMaterial color="#99D497" roughness={0.36} />
      </mesh>
      <mesh position={[0.2, 0.52, -0.05]} scale={[1.15, 0.62, 1]}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshStandardMaterial color="#87C687" roughness={0.36} />
      </mesh>
    </group>
  );
}

function BerryBouquetMesh({ color, accentColor }: { color: string; accentColor: string }) {
  const blossoms: { pos: [number, number, number]; col: string; r: number }[] = [
    { pos: [0, 0.58, 0], col: color, r: 0.1 },
    { pos: [-0.12, 0.52, 0.08], col: accentColor, r: 0.088 },
    { pos: [0.12, 0.53, 0.07], col: '#FFF2B8', r: 0.085 },
    { pos: [-0.08, 0.52, -0.1], col: '#FFFDF9', r: 0.082 },
    { pos: [0.1, 0.51, -0.09], col: color, r: 0.085 },
  ];
  return (
    <group>
      {/* Fluted pastel ceramic vase */}
      <mesh position={[0, 0.18, 0]} scale={[1, 1.25, 1]}>
        <sphereGeometry args={[0.17, 14, 12]} />
        <meshStandardMaterial color="#FFF4F8" roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.11, 0.09, 0.14, 14]} />
        <meshStandardMaterial color="#FFF4F8" roughness={0.26} />
      </mesh>
      {/* Ribbon around vase neck */}
      <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.098, 0.018, 8, 16]} />
        <meshStandardMaterial color={accentColor} roughness={0.3} />
      </mesh>
      {/* Foliage halo */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.15, 0.47, Math.sin(a) * 0.15]}
            scale={[0.9, 0.55, 0.9]}
          >
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#87D29E" roughness={0.36} />
          </mesh>
        );
      })}
      {/* Bouquet blossoms */}
      {blossoms.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[b.r, 10, 10]} />
          <meshStandardMaterial color={b.col} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

/* =========================================================================
   PLUSHIES (adorable cloud-pup plushie & lucky cat on cozy cushion)
   ========================================================================= */

function CloudPlushieMesh({ color, accentColor }: { color: string; accentColor: string }) {
  const plushRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!plushRef.current) return;
    plushRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.8) * 0.03;
  });

  return (
    <group>
      {/* Plump round pastel cushion */}
      <mesh position={[0, 0.08, 0]} scale={[1.15, 0.42, 1.15]}>
        <sphereGeometry args={[0.28, 16, 12]} />
        <meshStandardMaterial color={accentColor} roughness={0.4} />
      </mesh>
      {/* Miniature sitting cloud-pup plushie */}
      <group ref={plushRef} position={[0, 0.17, 0]}>
        {/* Torso */}
        <mesh position={[0, 0.14, 0]} scale={[1.05, 0.95, 0.95]}>
          <sphereGeometry args={[0.16, 14, 12]} />
          <meshStandardMaterial color={color} roughness={0.36} />
        </mesh>
        {/* Sitting paws */}
        {[-0.1, 0.1].map((x, idx) => (
          <mesh key={idx} position={[x, 0.06, 0.13]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color={color} roughness={0.36} />
          </mesh>
        ))}
        {/* Cute ribbon collar */}
        <mesh position={[0, 0.24, 0.13]} scale={[1.3, 0.7, 0.6]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshStandardMaterial color="#E66494" roughness={0.3} />
        </mesh>
        {/* Head */}
        <group position={[0, 0.37, 0.01]}>
          <mesh scale={[1.08, 0.96, 1]}>
            <sphereGeometry args={[0.18, 16, 14]} />
            <meshStandardMaterial color={color} roughness={0.34} />
          </mesh>
          {/* Floppy ears */}
          <mesh position={[-0.21, -0.02, 0]} rotation={[0, 0, -0.55]} scale={[0.62, 1.45, 0.5]}>
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color={color} roughness={0.36} />
          </mesh>
          <mesh position={[0.21, -0.02, 0]} rotation={[0, 0, 0.55]} scale={[0.62, 1.45, 0.5]}>
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color={color} roughness={0.36} />
          </mesh>
          {/* Eyes & blush */}
          {[-0.068, 0.068].map((x, i) => (
            <mesh key={i} position={[x, 0.01, 0.165]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color="#3F2D3A" roughness={0.22} />
            </mesh>
          ))}
          {[-0.11, 0.11].map((x, i) => (
            <mesh key={i} position={[x, -0.025, 0.15]} scale={[1.2, 0.7, 0.4]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshBasicMaterial color="#FFA8C8" transparent opacity={0.8} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function LuckyCatMesh({ color, accentColor }: { color: string; accentColor: string }) {
  const pawRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!pawRef.current) return;
    pawRef.current.rotation.x = -0.35 + Math.sin(state.clock.elapsedTime * 3.2) * 0.25;
  });

  return (
    <group>
      {/* Square-rounded zabuton cushion */}
      <mesh position={[0, 0.065, 0]}>
        <boxGeometry args={[0.52, 0.11, 0.52]} />
        <meshStandardMaterial color={accentColor} roughness={0.4} />
      </mesh>
      {/* Chubby lucky cat body */}
      <group position={[0, 0.14, 0]}>
        <mesh position={[0, 0.16, 0]} scale={[1.05, 1.12, 0.96]}>
          <sphereGeometry args={[0.17, 14, 12]} />
          <meshStandardMaterial color={color} roughness={0.3} />
        </mesh>
        {/* Berry collar + gold bell */}
        <mesh position={[0, 0.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.135, 0.024, 8, 16]} />
          <meshStandardMaterial color="#E65D8D" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.27, 0.155]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.2} />
        </mesh>
        {/* Beckoning raised paw */}
        <mesh ref={pawRef} position={[0.15, 0.32, 0.09]} rotation={[-0.35, 0, -0.25]}>
          <capsuleGeometry args={[0.042, 0.09, 6, 8]} />
          <meshStandardMaterial color={color} roughness={0.3} />
        </mesh>
        {/* Cat head + pointy pastel ears */}
        <group position={[0, 0.42, 0]}>
          <mesh scale={[1.08, 0.95, 0.96]}>
            <sphereGeometry args={[0.175, 16, 14]} />
            <meshStandardMaterial color={color} roughness={0.3} />
          </mesh>
          {[-0.11, 0.11].map((x, idx) => (
            <mesh key={idx} position={[x, 0.15, 0]} rotation={[0, 0, x < 0 ? 0.22 : -0.22]}>
              <coneGeometry args={[0.062, 0.12, 8]} />
              <meshStandardMaterial color={color} roughness={0.32} />
            </mesh>
          ))}
          {[-0.068, 0.068].map((x, i) => (
            <mesh key={i} position={[x, 0.015, 0.158]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color="#3F2D3A" roughness={0.22} />
            </mesh>
          ))}
          {[-0.11, 0.11].map((x, i) => (
            <mesh key={i} position={[x, -0.02, 0.145]} scale={[1.2, 0.7, 0.4]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshBasicMaterial color="#FFA8C8" transparent opacity={0.82} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
