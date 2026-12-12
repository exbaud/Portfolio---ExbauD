import { useEffect, useMemo } from 'react';
import { createContactShadowTexture } from './pcbTextures';

type SoftContactShadowProps = {
  y?: number;
  scaleX?: number;
  scaleZ?: number;
  opacity?: number;
};

export function SoftContactShadow({
  y = -1.86,
  scaleX = 4.4,
  scaleZ = 4.6,
  opacity = 0.65,
}: SoftContactShadowProps) {
  const texture = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[scaleX, scaleZ]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
}
