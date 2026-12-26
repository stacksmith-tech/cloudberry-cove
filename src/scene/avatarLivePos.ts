/**
 * Lightweight 60fps bridge between the local AvatarRig and camera OrbitControls.
 * Mutated inside useFrame with zero React/Zustand re-renders.
 */
export const localAvatarLive = {
  x: 0,
  y: 0,
  z: 1.35,
  isWalking: false,
  sceneLocation: 'island' as 'island' | 'cottage' | 'mystery',
};
