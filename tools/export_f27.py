"""Run with blender -b Veloce-F27.blend --python tools/export_f27.py"""
import bpy
import gzip
import json
import struct
from collections import defaultdict
from pathlib import Path
import numpy as np

# Bake geometry, not the Blender studio. Keep one copy of each axle's wheel.
root = bpy.data.objects['F27   /   VELOCE']
groups = defaultdict(list)
for ob in root.children_recursive:
    if ob.type == 'EMPTY' or ob.parent.name.endswith('/ R'):
        continue
    wheel = ob.parent != root
    group = ob.parent.name.split('/')[-2].strip() if wheel else 'Body'
    name = ob.name.split('.')[0]
    # The website draws the team name on the two sidepods.
    if name.startswith('Mark') and abs(abs(ob.location.y) - .502) < .001:
        continue
    if name in {'Drill', 'Moulding', 'Brake / lathe line', 'Centre lock / socket'}:
        continue
    if ob.type == 'CURVE':
        ob.data.resolution_u = 2
        ob.data.bevel_resolution = 1
    else:
        for mod in ob.modifiers:
            if mod.type == 'BEVEL':
                mod.segments = 1 if mod.width < .009 else 2
        if len(ob.data.polygons) > 160:
            ratio = .44
            if name in {'Pod / carbon sweep', 'Cowl / sweep', 'Floor / Venturi tray'}:
                ratio = .20
            if name in {'Undercut / sidepod', 'Crash structure • nose', 'Tapered engine cowl'}:
                ratio = .63
            if name == 'Slick / rounded shoulder':
                ratio = .68
            ob.modifiers.new('Web LOD', 'DECIMATE').ratio = ratio
    groups[group].append(ob)

doc = dict(asset=dict(version='2.0', generator='Veloce F27'),
           extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'],
           nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[],
           scenes=[dict(nodes=[])], scene=0)
binary = bytearray()

def accessor(data, component, kind, normalized=False, bounds=False):
    data = np.ascontiguousarray(data)
    view = dict(buffer=0, byteOffset=len(binary), byteLength=data.nbytes,
                target=34963 if kind == 'SCALAR' else 34962)
    if kind == 'VEC3':
        view['byteStride'] = data.strides[0]
    a = dict(bufferView=len(doc['bufferViews']), componentType=component,
             count=len(data), type=kind, normalized=normalized)
    if bounds:
        a.update(min=data[:, :3].min(axis=0).tolist(), max=data[:, :3].max(axis=0).tolist())
    doc['bufferViews'].append(view)
    doc['accessors'].append(a)
    binary.extend(data.tobytes())
    binary.extend(bytes(-len(binary) % 4))
    return len(doc['accessors']) - 1

def read(items, key, width, dtype=np.float32):
    arr = np.empty((len(items), width), dtype=dtype)
    items.foreach_get(key, arr.ravel())
    return arr

materials = {}
def material(mat, label):
    if label not in materials:
        shader = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        col = list(mat.diffuse_color)
        pbr = dict(baseColorFactor=col, roughnessFactor=mat.roughness, metallicFactor=mat.metallic)
        glow = col[:3] if shader.inputs['Emission Strength'].default_value else [0,0,0]
        materials[label] = len(doc['materials'])
        doc['materials'].append(dict(name=label, pbrMetallicRoughness=pbr, emissiveFactor=glow,
                                     doubleSided=True))
    return materials[label]

dg = bpy.context.evaluated_depsgraph_get()
total = 0
for group, pieces in groups.items():
    center = pieces[0].parent.matrix_world.translation.copy()
    scale = 3.0 if group == 'Body' else .4
    batches = defaultdict(list)
    for ob in pieces:
        ev = ob.evaluated_get(dg)
        mesh = ev.to_mesh()
        transform = ob.matrix_world.copy()
        transform.translation -= center
        mesh.transform(transform)
        pos = read(mesh.vertices, 'co', 3)
        tri = read(mesh.loop_triangles,'loops',3,np.int32)
        ids = read(mesh.loop_triangles,'material_index',1,np.int32).ravel()
        vertices = read(mesh.loops,'vertex_index',1,np.int32).ravel()
        normals = read(mesh.corner_normals,'vector',3)
        for mi in np.unique(ids):
            mat = mesh.materials[mi]
            label = mat.name.split(' / ')[-1].split(' • ')[0]
            if label == 'Porcelain' and ob.name.startswith('Mark') and group == 'Body':
                label = 'Ink'
            if label == 'Signal yellow' and ob.name.startswith(('Nose','Cowl','Pod','Fin')):
                label = 'Accent'
            loops = tri[ids == mi].ravel()
            xyz = pos[vertices[loops]][:,[0,2,1]]
            n = normals[loops][:,[0,2,1]]
            xyz[:,2] *= -1
            n[:,2] *= -1
            assert np.max(np.abs(xyz)) <= scale
            packed = np.zeros((len(xyz),8),dtype='<i2')
            packed[:,:3] = np.rint(xyz * (32767 / scale))
            packed[:,4:7] = np.rint(n * 127)
            batches[material(mat,label)].append(packed)
        ev.to_mesh_clear()
    primitives = []
    for mi, parts in batches.items():
        data = np.concatenate(parts)
        unique, order, idx = np.unique(data.view('V16').ravel(),return_index=True,return_inverse=True)
        vs = data[order]
        idx = idx.reshape(-1,3)
        total += len(idx)
        small = len(vs) <= 65535
        attributes = dict(POSITION=accessor(vs[:,:4],5122,'VEC3',True,True),
                          NORMAL=accessor(vs[:,4:].astype('i1'),5120,'VEC3',True))
        indices = accessor(idx.astype('<u2' if small else '<u4').ravel(),5123 if small else 5125,'SCALAR')
        primitives.append(dict(attributes=attributes, indices=indices, material=mi))
    for sign in ([1] if group == 'Body' else [1,-1]):
        node = dict(name=group, mesh=len(doc['meshes']), scale=[scale]*3,
                    translation=[center.x,center.z,-center.y*sign])
        if sign < 0:
            node['rotation'] = [0,1,0,0]
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append(node)
    doc['meshes'].append(dict(name=group,primitives=primitives))
    print(group,len(primitives),len(binary))
doc['buffers'] = [dict(byteLength=len(binary))]
header = json.dumps(doc,separators=(',',':')).encode()
header += b' ' * (-len(header) % 4)
glb = struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(binary),len(header),b'JSON') + header
glb += struct.pack('<I4s',len(binary),b'BIN\0') + binary
output = Path.cwd()/'assets'/'veloce-f27.glb.gz'
output.write_bytes(gzip.compress(glb,compresslevel=9,mtime=0))
print(total, len(glb),output,output.stat().st_size)
print([m['name'] for m in doc['materials']])
