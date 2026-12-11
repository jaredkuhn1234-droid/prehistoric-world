"""Build the marine atlas from Natural Earth's 110m and 50m country GeoJSON."""
import json
import sys
from pathlib import Path

WIDTH, HEIGHT = 660, 396
OVERVIEW = (-125, 24, 62, 66)
REGION = (3.5, 50.14, 6.55, 51.75)
INSET = (232, 201, 252, 178)


def land(filename, bounds, frame):
    west, south, east, north = bounds
    left, top, width, height = frame
    features = json.loads(Path(filename).read_text())["features"]
    paths = []
    for feature in features:
        geometry = feature["geometry"]
        polygons = geometry["coordinates"]
        if geometry["type"] == "Polygon":
            polygons = [polygons]
        for polygon in polygons:
            lons, lats = zip(*polygon[0])
            if max(lons) < west or min(lons) > east or max(lats) < south or min(lats) > north:
                continue
            rings = []
            for ring in polygon:
                points = [
                    f"{left + (lon - west) * width / (east - west):.1f},"
                    f"{top + (north - lat) * height / (north - south):.1f}"
                    for lon, lat in ring
                ]
                rings.append(f'M{" ".join(points)}Z')
            paths.append(f'<path d="{"".join(rings)}"/>')
    return "\n".join(paths)


overview = land(sys.argv[1], OVERVIEW, (0, 0, WIDTH, HEIGHT))
inset = land(sys.argv[2], REGION, INSET)
svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}">
  <defs><clipPath id="region"><rect x="232" y="201" width="252" height="178"/></clipPath></defs>
  <rect width="660" height="396" fill="#102d40"/>
  <g fill="#284650" stroke="#7a98a0" stroke-width=".85" fill-rule="evenodd">
{overview}
  </g>
  <g fill="#c7e0e3" font-family="system-ui,sans-serif" font-size="20" letter-spacing="1">
    <text x="31" y="88">CANADA</text>
    <text x="37" y="230">UNITED STATES</text>
    <text x="285" y="160">ATLANTIC</text>
    <text x="545" y="76">RUSSIA</text>
  </g>
  <path d="M461 141l-28 60" stroke="#9ec4ca" stroke-width="1.5" fill="none"/>
  <circle cx="461" cy="141" r="7" stroke="#9ec4ca" stroke-width="1.5" fill="none"/>
  <g clip-path="url(#region)">
    <rect x="232" y="201" width="252" height="178" fill="#102d40"/>
    <g fill="#284650" stroke="#91adb2" stroke-width="1.4" fill-rule="evenodd">
{inset}
    </g>
    <g fill="#e2f2f3" font-family="system-ui,sans-serif" font-size="16">
      <text x="287" y="329">BELGIUM</text>
      <text x="335" y="229">NETHERLANDS</text>
      <text x="403" y="365">GERMANY</text>
    </g>
  </g>
  <rect x="232" y="201" width="252" height="178" fill="none" stroke="#b1d6d9" stroke-width="1.5"/>
</svg>
"""
(Path(__file__).resolve().parents[1] / "assets/mosasaurus-fossil-map.svg").write_text(svg)
