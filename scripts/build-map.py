"""Build the static locator map from Natural Earth GeoJSON.

Pass the 110m admin-0 countries and 50m admin-1 boundary lines, in that order.
"""
import json
from pathlib import Path
import sys


def point(lon, lat, *_):
    return (lon + 130) * 660 / 45, (59 - lat) * 440 / 30


def path(coords, close=False):
    pairs = " ".join(f"{x:.1f},{y:.1f}" for x, y in (point(*p) for p in coords))
    return f"M{pairs}" + ("Z" if close else "")


countries, borders = [json.loads(Path(p).read_text())["features"] for p in sys.argv[1:]]
land = []
for feature in countries:
    if feature["properties"]["ADMIN"] not in {"Canada", "United States of America", "Mexico"}:
        continue
    geometry = feature["geometry"]
    polygons = geometry["coordinates"]
    if geometry["type"] == "Polygon":
        polygons = [polygons]
    for polygon in polygons:
        land.append(f'<path d="{"".join(path(ring, True) for ring in polygon)}"/>')

lines = []
for feature in borders:
    geometry = feature["geometry"]
    if geometry["type"] == "LineString":
        segments = [geometry["coordinates"]]
    elif geometry["type"] == "MultiLineString":
        segments = geometry["coordinates"]
    else:
        continue
    for segment in segments:
        if any(-132 <= p[0] <= -83 and 27 <= p[1] <= 61 for p in segment):
            lines.append(f'<path d="{path(segment)}"/>')

labels = [
    (-114, 55, "CANADA"), (-111, 34, "UNITED STATES"), (-104, 30, "MEXICO"),
    (-115, 51, "AB"), (-105, 53, "SK"), (-111, 46.2, "MT"),
    (-100, 47.5, "ND"), (-98, 44, "SD"), (-108, 42.7, "WY"),
]
text = []
for lon, lat, label in labels:
    x, y = point(lon, lat)
    text.append(f'<text x="{x:.1f}" y="{y:.1f}">{label}</text>')

svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 440">
  <rect width="660" height="440" fill="#142321"/>
  <g fill="#34483c" stroke="#859182" stroke-width="1" fill-rule="evenodd">{''.join(land)}</g>
  <g fill="none" stroke="#728074" stroke-width=".65">{''.join(lines)}</g>
  <g fill="#d3dbce" font-family="system-ui,sans-serif" font-size="15" letter-spacing="2">{''.join(text)}</g>
</svg>
"""
(Path(__file__).resolve().parents[1] / "assets/fossil-map.svg").write_text(svg)
