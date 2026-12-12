import * as THREE from 'three';

export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  return shape;
}

export function createExtrudedRoundedPlate(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelSize = 0.015
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 10,
  });
  geometry.center();
  return geometry;
}

export function createMotherboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep circuit-board green solder mask
    ctx.fillStyle = '#0D2818';
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle fiberglass weave grid
    ctx.strokeStyle = 'rgba(25, 74, 45, 0.45)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }
    for (let y = 0; y <= 1024; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Copper PCB traces
    const drawTrace = (points: Array<[number, number]>, width = 4, color = '#C87A3E') => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      points.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Solder pads at endpoints
      const start = points[0];
      const end = points[points.length - 1];
      for (const [vx, vy] of [start, end]) {
        ctx.fillStyle = '#D99358';
        ctx.beginPath();
        ctx.arc(vx, vy, width + 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0B0D10';
        ctx.beginPath();
        ctx.arc(vx, vy, Math.max(1.5, width * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Upper camera & sensor bus
    drawTrace([[72, 90], [72, 220], [168, 316], [168, 430]], 4);
    drawTrace([[96, 90], [96, 206], [190, 300], [190, 430]], 3.5);
    drawTrace([[420, 120], [420, 260], [340, 340], [340, 430]], 4);

    // Parallel memory bus to lower memory bank
    for (let i = 0; i < 6; i++) {
      const offset = i * 16;
      drawTrace(
        [
          [170 + offset, 570],
          [170 + offset, 700],
          [140 + offset * 1.15, 740],
          [140 + offset * 1.15, 860],
        ],
        3,
        i === 2 ? '#2777FF' : '#C87A3E'
      );
    }

    // Perimeter antenna & power rails
    drawTrace([[44, 150], [44, 920], [120, 960]], 4.5, '#C87A3E');
    drawTrace([[468, 180], [468, 880], [390, 950]], 4.5, '#2777FF');

    // Ground plane copper mounting rings at corners
    for (const [cx, cy] of [
      [42, 48],
      [470, 48],
      [42, 976],
      [470, 976],
    ]) {
      ctx.fillStyle = '#C87A3E';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0D2818';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createBannerFallbackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0B0D10';
    ctx.fillRect(0, 0, 640, 360);
    ctx.strokeStyle = '#2777FF';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 604, 324);
    ctx.strokeStyle = '#C87A3E';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 28, 584, 304);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createTrophyStickerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#12161C';
    ctx.fillRect(0, 0, 256, 256);

    // Copper outer ring
    ctx.strokeStyle = '#C87A3E';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();

    // Inner Kali blue signal ring
    ctx.strokeStyle = '#2777FF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();

    // Geometric copper trophy emblem (no invented text)
    ctx.fillStyle = '#C87A3E';
    ctx.beginPath();
    ctx.moveTo(86, 76);
    ctx.lineTo(170, 76);
    ctx.lineTo(156, 134);
    ctx.quadraticCurveTo(128, 152, 100, 134);
    ctx.closePath();
    ctx.fill();

    // Trophy handles
    ctx.strokeStyle = '#C87A3E';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(82, 102, 16, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(174, 102, 16, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // Stem & pedestal
    ctx.fillRect(120, 140, 16, 28);
    ctx.fillRect(96, 168, 64, 14);
    ctx.fillStyle = '#2777FF';
    ctx.fillRect(108, 184, 40, 6);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createMemoryModuleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep matte-black/charcoal substrate over dark green PCB rail
    ctx.fillStyle = '#0E1218';
    ctx.fillRect(0, 0, 512, 128);

    // Top/bottom deep circuit-board green strips
    ctx.fillStyle = '#0D2818';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillRect(0, 86, 512, 20);

    // Subtle hairline copper traces
    ctx.strokeStyle = '#9C5D2D';
    ctx.lineWidth = 2;
    for (let x = 22; x < 490; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, 102);
      ctx.stroke();
    }

    // 4 matte dark silicon DRAM dies across the stick
    for (let i = 0; i < 4; i++) {
      const cx = 28 + i * 116;
      ctx.fillStyle = '#171C24';
      ctx.fillRect(cx, 26, 94, 58);
      ctx.strokeStyle = '#2B3340';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, 26, 94, 58);
      // Pin-1 copper corner dot
      ctx.fillStyle = '#C87A3E';
      ctx.beginPath();
      ctx.arc(cx + 9, 35, 3, 0, Math.PI * 2);
      ctx.fill();
      // Subtle silkscreen divider lines inside IC
      ctx.fillStyle = '#252D3A';
      ctx.fillRect(cx + 18, 48, 58, 3);
      ctx.fillRect(cx + 18, 58, 42, 3);
    }

    // Copper edge contact fingers along bottom rail
    ctx.fillStyle = '#B86E35';
    for (let x = 16; x < 496; x += 12) {
      ctx.fillRect(x, 108, 7, 20);
    }

    // Center notch divider
    ctx.fillStyle = '#080A0D';
    ctx.fillRect(246, 104, 16, 24);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(2, 4, 8, 0.72)');
    grad.addColorStop(0.45, 'rgba(4, 8, 14, 0.36)');
    grad.addColorStop(1, 'rgba(11, 13, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSkillChipTexture(underside = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (!underside) {
      ctx.fillStyle = '#141922';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#2B3544';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 236, 236);

      // Pin-1 copper bevel indicator
      ctx.fillStyle = '#C87A3E';
      ctx.beginPath();
      ctx.arc(36, 36, 11, 0, Math.PI * 2);
      ctx.fill();

      // Silicon core etched bars
      ctx.fillStyle = '#212A38';
      ctx.fillRect(54, 62, 148, 132);
      ctx.strokeStyle = '#2777FF';
      ctx.lineWidth = 3;
      ctx.strokeRect(66, 74, 124, 108);
      ctx.fillStyle = '#C87A3E';
      ctx.fillRect(84, 118, 88, 6);
      ctx.fillStyle = '#2777FF';
      ctx.fillRect(84, 134, 54, 6);
    } else {
      // Copper BGA solder-pad array exposed on chip flip
      ctx.fillStyle = '#0D2818';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#C87A3E';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 240, 240);

      for (let gx = 28; gx <= 228; gx += 25) {
        for (let gy = 28; gy <= 228; gy += 25) {
          const isCenter = gx > 85 && gx < 170 && gy > 85 && gy < 170;
          ctx.fillStyle = isCenter ? '#2777FF' : '#D99358';
          ctx.beginPath();
          ctx.arc(gx, gy, isCenter ? 6 : 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createAvatarFallbackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#12161C';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#C87A3E';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 232, 232);
    ctx.fillStyle = '#2777FF';
    ctx.font = 'bold 92px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EB', 128, 132);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export type CopperSweepUniforms = {
  uSweepTime: { value: number };
  uSweepStrength: { value: number };
};

export function createCopperSweepMaterial(
  uniforms: CopperSweepUniforms,
  options?: { color?: string; roughness?: number; metalness?: number }
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: options?.color ?? '#C87A3E',
    roughness: options?.roughness ?? 0.28,
    metalness: options?.metalness ?? 0.88,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSweepTime = uniforms.uSweepTime;
    shader.uniforms.uSweepStrength = uniforms.uSweepStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCopperWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vCopperWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSweepTime;
        uniform float uSweepStrength;
        varying vec3 vCopperWorldPos;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float sweepWave = fract(uSweepTime * 0.35) * 8.0 - 4.0;
        float distBand = abs((vCopperWorldPos.y + vCopperWorldPos.x * 0.45) - sweepWave);
        float sheen = smoothstep(0.55, 0.0, distBand) * uSweepStrength;
        totalEmissiveRadiance += vec3(0.95, 0.62, 0.32) * sheen;`
      );
  };

  material.customProgramCacheKey = () => 'copper-sweep-v1';
  return material;
}

