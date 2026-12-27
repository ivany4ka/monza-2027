'use strict';

// This site ships a classic (non-module) Three.js build. Read only the
// quantized mesh subset produced by tools/export_f27.py, with no CDN requests.
async function loadF27(T) {
  const response = await fetch('assets/veloce-f27.glb.gz');
  if (!response.ok) throw new Error('F27 HTTP ' + response.status);
  const bytes = await response.arrayBuffer();
  // Some hosts set Content-Encoding: gzip and browsers inflate the body first.
  const buffer = new Uint8Array(bytes)[0] === 31
    ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : bytes;
  const header = new DataView(buffer);
  if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(8, true) !== buffer.byteLength)
    throw new Error('Invalid F27 asset');
  const size = header.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, size)));
  const types = {5120: Int8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array};

  function attribute(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const ArrayType = types[a.componentType];
    const data = new ArrayType(buffer, 28 + size + view.byteOffset, view.byteLength / ArrayType.BYTES_PER_ELEMENT);
    if (a.type === 'SCALAR') return new T.BufferAttribute(data, 1);
    // vec3 attributes have one padding component for GPU alignment.
    const interleaved = new T.InterleavedBuffer(data, view.byteStride / ArrayType.BYTES_PER_ELEMENT);
    return new T.InterleavedBufferAttribute(interleaved, 3, 0, a.normalized);
  }

  const paints = new Map();
  const materials = gltf.materials.map(({name, pbrMetallicRoughness: p, emissiveFactor}) => {
    const material = new T.MeshStandardMaterial({
      name, color: new T.Color().fromArray(p.baseColorFactor),
      metalness: p.metallicFactor, roughness: p.roughnessFactor,
      emissive: new T.Color().fromArray(emissiveFactor), side: T.DoubleSide
    });
    paints.set(name, material);
    return material;
  });
  const parts = gltf.meshes.map(mesh => mesh.primitives.map(p => {
    const geo = new T.BufferGeometry();
    geo.setIndex(attribute(p.indices));
    geo.setAttribute('position', attribute(p.attributes.POSITION));
    geo.setAttribute('normal', attribute(p.attributes.NORMAL));
    return new T.Mesh(geo, materials[p.material]);
  }));
  const car = new T.Group(), wheels = [];
  car.name = 'Veloce F27';
  for (const node of gltf.nodes) {
    const pivot = new T.Group(), part = new T.Group();
    pivot.position.fromArray(node.translation);
    if (node.rotation) part.quaternion.fromArray(node.rotation);
    part.scale.fromArray(node.scale);
    for (const mesh of parts[node.mesh]) part.add(mesh.clone());
    pivot.add(part);
    car.add(pivot);
    if (node.name !== 'Body') wheels.push(pivot);
  }

  // Follow the curved upper surface of the two sidepods with one shared print.
  const print = document.createElement('canvas');
  print.width = 768; print.height = 144;
  const ctx = print.getContext('2d');
  const ink = new T.CanvasTexture(print);
  ink.colorSpace = T.SRGBColorSpace;
  ink.anisotropy = 4;
  const decal = new T.MeshStandardMaterial({
    map: ink, roughness: .34, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    side: T.DoubleSide
  });
  for (const sign of [-1, 1]) {
    const plane = new T.PlaneGeometry(.53, .10, 12, 2);
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; ++i) {
      const x = -.245 + sign * pos.getX(i);
      pos.setXYZ(i, x, .555 - .061 * (x + .27) - .069 * (x + .27) ** 2, sign * (.50 - pos.getY(i)));
    }
    plane.computeVertexNormals();
    car.add(new T.Mesh(plane, decal));
  }
  function livery(id) {
    const [name,,,,,color,accent] = teams[id];
    const contrast = [1,6,7,9].includes(id) ? '#101217' : '#fff';
    paints.get('Rosso corsa').color.set(color);
    paints.get('Dark cherry').color.set(color).multiplyScalar(.34);
    paints.get('Accent').color.set(accent);
    paints.get('Ink').color.set(contrast);
    ctx.clearRect(0, 0, print.width, print.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 126px Arial';
    ctx.fillStyle = contrast;
    ctx.fillText(name.toUpperCase(), 384, 75, 745);
    ink.needsUpdate = true;
  }
  return {car, wheels, livery, radius: .36};
}
