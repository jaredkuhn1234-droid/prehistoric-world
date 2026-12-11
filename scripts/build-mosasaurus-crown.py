"""Export the original illustrative crown with Blender; no scan is used."""

import math
from pathlib import Path

import bpy


bpy.ops.wm.read_factory_settings(use_empty=True)
vertices = []
faces = []
sides = 80
rings = 48

# Model a tapered, recurved crown with a lens-shaped section and two carinae.
# Coordinates describe a teaching model, with no specimen scale.
for ring in range(rings):
    fraction = ring / rings
    width = 0.24 * (1 - fraction) ** 0.68 * (1 + 0.26 * fraction)
    depth = 0.15 * (1 - fraction) ** 0.84
    curve = 0.30 * fraction ** 2.3
    for index in range(sides):
        angle = 2 * math.pi * index / sides
        # Flatten the section near the two ends of its long axis into edges.
        side = math.sin(angle)
        face_depth = math.copysign(abs(side) ** 1.34, side)
        vertices.append((curve + width * math.cos(angle), depth * face_depth, fraction))
    if ring:
        low = (ring - 1) * sides
        high = ring * sides
        for index in range(sides):
            following = (index + 1) % sides
            faces.append((low + index, low + following, high + following, high + index))

tip = len(vertices)
vertices.append((0.30, 0, 1))
for index in range(sides):
    faces.append(((rings - 1) * sides + index, (rings - 1) * sides + (index + 1) % sides, tip))
faces.append(tuple(reversed(range(sides))))

mesh = bpy.data.meshes.new("Illustrative Mosasaurus crown")
mesh.from_pydata(vertices, [], faces)
mesh.update()
for polygon in mesh.polygons:
    polygon.use_smooth = len(polygon.vertices) < sides

crown = bpy.data.objects.new("Mosasaurus crown teaching model", mesh)
bpy.context.collection.objects.link(crown)
material = bpy.data.materials.new("Crown")
material.use_nodes = True
shader = material.node_tree.nodes.get("Principled BSDF")
shader.inputs["Base Color"].default_value = (0.62, 0.40, 0.21, 1)
shader.inputs["Roughness"].default_value = 0.59
mesh.materials.append(material)

root = Path(__file__).resolve().parents[1]
bpy.ops.export_scene.gltf(filepath=str(root / "assets/models/mosasaurus-crown-reconstruction.glb"), export_format="GLB")
