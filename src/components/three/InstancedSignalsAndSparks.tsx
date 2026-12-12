import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec3Tuple } from '../../types';

type InstancedSignalsAndSparksProps = {
  curves: readonly THREE.CatmullRomCurve3[];
  activeTraceCurve: THREE.CatmullRomCurve3 | null;
  sparkOrigin: Vec3Tuple;
  sparkNonce: number;
  particleRatio: number;
  showSignals?: boolean;
  paused?: boolean;
};

const MAX_SIGNALS = 26;
const MAX_SPARKS = 28;

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _color = new THREE.Color();

type SparkParticle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  isBlue: boolean;
};

export function InstancedSignalsAndSparks({
  curves,
  activeTraceCurve,
  sparkOrigin,
  sparkNonce,
  particleRatio,
  showSignals = true,
  paused = false,
}: InstancedSignalsAndSparksProps) {
  const signalMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const sparkMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const signalCount = Math.max(6, Math.round(MAX_SIGNALS * particleRatio));
  const sparkCount = Math.max(8, Math.round(MAX_SPARKS * particleRatio));

  const sparkPoolRef = useRef<SparkParticle[]>(
    Array.from({ length: MAX_SPARKS }, (_, i) => ({
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.55,
      isBlue: i % 3 === 0,
    }))
  );

  const lastSparkNonceRef = useRef(0);
  const elapsedRef = useRef(0);

  const signalGeo = useMemo(() => new THREE.SphereGeometry(0.024, 8, 8), []);
  const sparkGeo = useMemo(() => new THREE.OctahedronGeometry(0.022, 0), []);

  const signalMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        toneMapped: false,
      }),
    []
  );

  const sparkMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      signalGeo.dispose();
      sparkGeo.dispose();
      signalMat.dispose();
      sparkMat.dispose();
    };
  }, [signalGeo, sparkGeo, signalMat, sparkMat]);

  // Pre-seed instance colors once
  useEffect(() => {
    const sMesh = signalMeshRef.current;
    if (sMesh) {
      for (let i = 0; i < MAX_SIGNALS; i++) {
        _color.set(i % 4 === 0 ? '#E8A56B' : '#2777FF');
        sMesh.setColorAt(i, _color);
      }
      if (sMesh.instanceColor) sMesh.instanceColor.needsUpdate = true;
    }

    const pMesh = sparkMeshRef.current;
    if (pMesh) {
      for (let i = 0; i < MAX_SPARKS; i++) {
        _color.set(i % 3 === 0 ? '#5FA0FF' : '#F2A35E');
        pMesh.setColorAt(i, _color);
      }
      if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    }
  }, []);

  // Trigger deterministic radial burst on tap/action
  useEffect(() => {
    if (sparkNonce === 0 || sparkNonce === lastSparkNonceRef.current) return;
    lastSparkNonceRef.current = sparkNonce;

    const pool = sparkPoolRef.current;
    for (let i = 0; i < sparkCount; i++) {
      const p = pool[i];
      const angle = (i / sparkCount) * Math.PI * 2 + (sparkNonce % 5) * 0.35;
      const elev = ((i % 5) - 2) * 0.28;
      const speed = 1.05 + (i % 4) * 0.42;
      p.x = sparkOrigin[0];
      p.y = sparkOrigin[1];
      p.z = sparkOrigin[2];
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed * 0.65 + elev + 0.45;
      p.vz = Math.sin(angle * 1.7) * speed * 0.85;
      p.maxLife = 0.48 + (i % 3) * 0.1;
      p.life = p.maxLife;
    }
  }, [sparkNonce, sparkOrigin, sparkCount]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    if (!paused) {
      elapsedRef.current += dt;
    }

    const tNow = elapsedRef.current;
    const sMesh = signalMeshRef.current;
    if (sMesh && curves.length > 0) {
      for (let i = 0; i < MAX_SIGNALS; i++) {
        if (!showSignals || i >= signalCount) {
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          sMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }

        const isEscort = activeTraceCurve !== null && i < 4;
        const curve = isEscort
          ? activeTraceCurve
          : curves[i % curves.length];
        const speed = isEscort ? 1.15 : 0.28 + (i % 5) * 0.05;
        const u = (tNow * speed + i * 0.17) % 1;

        curve.getPointAt(u, _pt);
        curve.getTangentAt(u, _tan);

        _dummy.position.copy(_pt);
        _dummy.scale.setScalar(isEscort ? 1.45 : 0.85);
        _dummy.updateMatrix();
        sMesh.setMatrixAt(i, _dummy.matrix);
      }
      sMesh.instanceMatrix.needsUpdate = true;
    }

    const pMesh = sparkMeshRef.current;
    if (pMesh) {
      const pool = sparkPoolRef.current;
      for (let i = 0; i < MAX_SPARKS; i++) {
        const p = pool[i];
        if (i >= sparkCount || p.life <= 0) {
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          pMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }

        if (!paused) {
          p.life = Math.max(0, p.life - dt);
          p.vy -= 2.4 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        }

        const ratio = p.life / p.maxLife;
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(tNow * 5 + i, tNow * 4, 0);
        _dummy.scale.setScalar(Math.max(0.01, ratio * 1.35));
        _dummy.updateMatrix();
        pMesh.setMatrixAt(i, _dummy.matrix);
      }
      pMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh
        ref={signalMeshRef}
        args={[signalGeo, signalMat, MAX_SIGNALS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={sparkMeshRef}
        args={[sparkGeo, sparkMat, MAX_SPARKS]}
        frustumCulled={false}
      />
    </group>
  );
}
