import * as THREE from 'three';

let sharedGradientMap: THREE.DataTexture | null = null;
let sharedOutlineMat: THREE.MeshBasicMaterial | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (sharedGradientMap) return sharedGradientMap;
  // 5-step high-contrast comic cel-shading ramp for crisp armor & character facets
  const colors = new Uint8Array([
    58, 66, 92, 255,
    114, 124, 156, 255,
    178, 188, 214, 255,
    232, 236, 248, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 5, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

export function getOutlineMaterial(): THREE.MeshBasicMaterial {
  if (!sharedOutlineMat) {
    sharedOutlineMat = new THREE.MeshBasicMaterial({
      color: 0x090c14,
      side: THREE.BackSide,
    });
  }
  return sharedOutlineMat;
}

const smoothOutlineCache = new Map<string, THREE.BufferGeometry>();

/**
 * Extrudes vertices along position-averaged smooth normals so hard-edged
 * beveled boxes and cylinders produce seamless comic outlines.
 * Results are cached by (source.uuid, thickness) so cloned rigs share GPU buffers.
 */
export function createSmoothOutlineGeometry(
  source: THREE.BufferGeometry,
  thickness = 0.028,
): THREE.BufferGeometry {
  const cacheKey = `${source.uuid}_${thickness.toFixed(4)}`;
  const cached = smoothOutlineCache.get(cacheKey);
  if (cached) return cached;

  const geom = source.clone();
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const norm = geom.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (!pos || !norm) {
    smoothOutlineCache.set(cacheKey, geom);
    return geom;
  }

  const accum = new Map<number, [number, number, number]>();
  const keyFor = (i: number): number => {
    const ix = Math.round(pos.getX(i) * 1000) + 32768;
    const iy = Math.round(pos.getY(i) * 1000) + 32768;
    const iz = Math.round(pos.getZ(i) * 1000) + 32768;
    return (ix * 65536 + iy) * 65536 + iz;
  };

  for (let i = 0; i < pos.count; i++) {
    const key = keyFor(i);
    let v = accum.get(key);
    if (!v) {
      v = [0, 0, 0];
      accum.set(key, v);
    }
    v[0] += norm.getX(i);
    v[1] += norm.getY(i);
    v[2] += norm.getZ(i);
  }

  for (const v of accum.values()) {
    const lenSq = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
    if (lenSq > 1e-8) {
      const invLen = 1 / Math.sqrt(lenSq);
      v[0] *= invLen;
      v[1] *= invLen;
      v[2] *= invLen;
    }
  }

  for (let i = 0; i < pos.count; i++) {
    const avg = accum.get(keyFor(i));
    if (!avg) continue;
    pos.setXYZ(
      i,
      pos.getX(i) + avg[0] * thickness,
      pos.getY(i) + avg[1] * thickness,
      pos.getZ(i) + avg[2] * thickness,
    );
  }
  pos.needsUpdate = true;
  smoothOutlineCache.set(cacheKey, geom);
  return geom;
}

export interface PaletteMap {
  [materialName: string]: {
    color?: number;
    emissive?: number;
    emissiveIntensity?: number;
    map?: THREE.Texture;
  };
}

export function applyCelStyle(
  root: THREE.Object3D,
  options: {
    outlineThickness?: number;
    palette?: PaletteMap;
    castShadow?: boolean;
    receiveShadow?: boolean;
  } = {},
): Map<string, THREE.MeshToonMaterial> {
  const gradientMap = getToonGradientMap();
  const outlineMat = getOutlineMaterial();
  const thickness = options.outlineThickness ?? 0.026;
  const matCache = new Map<string, THREE.MeshToonMaterial>();
  const meshes: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !obj.userData.isOutline) {
      meshes.push(obj as THREE.Mesh);
    }
  });

  for (const mesh of meshes) {
    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? false;

    const origMat = mesh.material as THREE.MeshStandardMaterial | THREE.Material;
    const matName = origMat?.name || mesh.name;
    let toonMat = matCache.get(matName);

    if (!toonMat) {
      const override = options.palette?.[matName];
      const std = origMat as THREE.MeshStandardMaterial;
      const baseColor = override?.color !== undefined
        ? new THREE.Color(override.color)
        : std?.color
          ? std.color.clone()
          : new THREE.Color(0xffffff);

      const emissive = override?.emissive !== undefined
        ? new THREE.Color(override.emissive)
        : std?.emissive
          ? std.emissive.clone()
          : new THREE.Color(0x000000);

      const hasEmissive = emissive.r + emissive.g + emissive.b > 0.01;
      toonMat = new THREE.MeshToonMaterial({
        name: matName,
        color: baseColor,
        gradientMap,
        emissive,
        emissiveIntensity: override?.emissiveIntensity ?? (hasEmissive ? 0.9 : 0),
        map: override?.map ?? std?.map ?? null,
      });
      toonMat.userData.origEmissiveHex = emissive.getHex();
      toonMat.userData.origEmissiveIntensity = toonMat.emissiveIntensity;
      matCache.set(matName, toonMat);
    }
    mesh.material = toonMat;

    if (thickness > 0) {
      const outlineGeom = createSmoothOutlineGeometry(mesh.geometry, thickness);
      const outline = new THREE.Mesh(outlineGeom, outlineMat);
      outline.userData.isOutline = true;
      outline.castShadow = false;
      outline.receiveShadow = false;
      mesh.add(outline);
    }
  }

  return matCache;
}

export function makeComicBillboardBar(label: string, colorHex: string): {
  sprite: THREE.Sprite;
  update: (hpRatio: number) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  const draw = (ratio: number) => {
    ctx.clearRect(0, 0, 256, 68);
    // Name pill
    ctx.font = 'bold 24px Bangers, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0f121c';
    ctx.strokeText(label, 128, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 128, 26);

    // HP bar background
    const bx = 34;
    const by = 36;
    const bw = 188;
    const bh = 20;
    ctx.fillStyle = '#0f121c';
    ctx.beginPath();
    ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, 8);
    ctx.fill();

    ctx.fillStyle = '#252d46';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 5);
    ctx.fill();

    const clamped = Math.max(0, Math.min(1, ratio));
    if (clamped > 0) {
      ctx.fillStyle = clamped < 0.3 ? '#ff3e4e' : colorHex;
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(6, bw * clamped), bh, 5);
      ctx.fill();
    }
    tex.needsUpdate = true;
  };

  draw(1);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.64, 1);

  return { sprite, update: draw };
}
