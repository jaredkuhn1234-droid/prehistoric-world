"""Build the original Mosasaurus teaching model and its procedural finish."""

import math
from array import array
from pathlib import Path

import bpy
from mathutils import Vector, noise


SIDES = 80
RINGS = 48


def color_texture():
    width, height = 512, 768
    pixels = array("f")
    colors = ((0.24, 0.17, 0.12), (0.87, 0.72, 0.53))
    for row in range(height):
        t = max(0, (row / (height - 1) - 0.0625) / 0.9375)
        for column in range(width):
            angle = math.tau * column / (width - 1)
            x, y = math.cos(angle), math.sin(angle)
            cloud = noise.noise(Vector((x * 2.5, y * 2.5, t * 5.5)))
            grain = noise.noise(Vector((x * 29, y * 29, t * 40)))
            fine = noise.noise(Vector((x * 89, y * 89, t * 145)))
            streak = noise.noise(Vector((x * 22, y * 22, t * 2.6)))
            edge = abs(x) ** 16
            tone = 0.39 + 0.27 * t + 0.27 * cloud + 0.12 * grain
            tone += 0.05 * fine + 0.057 * streak + 0.09 * edge
            tone = max(0, min(1, tone))
            pixels.extend(a + (b - a) * tone for a, b in zip(*colors))
            pixels.append(1)
    texture = bpy.data.images.new("Procedural crown color", width, height, alpha=False)
    texture.pixels.foreach_set(pixels)
    texture.pack()
    return texture


def crown_mesh():
    vertices = []
    faces = []

    # The two long edges sit on a curved, tapered crown. Units are illustrative.
    for ring in range(RINGS):
        t = ring / RINGS
        width = 0.24 * (1 - t) ** 0.68 * (1 + 0.26 * t)
        depth = 0.15 * (1 - t) ** 0.84
        curve = 0.30 * t ** 2.3
        for index in range(SIDES):
            angle = math.tau * index / SIDES
            side = math.sin(angle)
            face_depth = math.copysign(abs(side) ** 1.34, side)
            vertices.append((curve + width * math.cos(angle), depth * face_depth, t))
        if ring:
            low = (ring - 1) * SIDES
            high = ring * SIDES
            for index in range(SIDES):
                following = (index + 1) % SIDES
                faces.append((low + index, low + following, high + following, high + index))

    tip = len(vertices)
    vertices.append((0.30, 0, 1))
    for index in range(SIDES):
        faces.append(((RINGS - 1) * SIDES + index, (RINGS - 1) * SIDES + (index + 1) % SIDES, tip))
    faces.append(tuple(reversed(range(SIDES))))

    mesh = bpy.data.meshes.new("Illustrative Mosasaurus crown")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uvs = mesh.uv_layers.new().data
    for polygon in mesh.polygons:
        polygon.use_smooth = polygon.index != len(mesh.polygons) - 1
        if not polygon.use_smooth:
            for loop_index, vertex in zip(polygon.loop_indices, polygon.vertices):
                x, y, _ = vertices[vertex]
                uvs[loop_index].uv = (0.5 + x, 0.03125 + y * 0.18)
            continue

        columns = [vertex % SIDES for vertex in polygon.vertices if vertex != tip]
        crosses_seam = 0 in columns and SIDES - 1 in columns
        us = [(SIDES if crosses_seam and col == 0 else col) / SIDES for col in columns]
        body_u = iter(us)
        for loop_index, vertex in zip(polygon.loop_indices, polygon.vertices):
            u = sum(us) / len(us) if vertex == tip else next(body_u)
            uvs[loop_index].uv = (u, 0.0625 + vertices[vertex][2] * 0.9375)
    return mesh


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = crown_mesh()
    crown = bpy.data.objects.new("Mosasaurus crown teaching model", mesh)
    bpy.context.collection.objects.link(crown)
    material = bpy.data.materials.new("Illustrative enamel")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.44
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = color_texture()
    material.node_tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)

    root = Path(__file__).resolve().parents[1]
    bpy.ops.export_scene.gltf(
        filepath=str(root / "assets/models/mosasaurus-crown-reconstruction.glb"),
        export_format="GLB",
    )


if __name__ == "__main__":
    main()
