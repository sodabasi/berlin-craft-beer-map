"""Turn the raw Overture layers into two small GeoJSON files for the web map.

region.json covers Berlin and Brandenburg at low zoom, city.json covers Berlin up close.
Both are plain JSON arrays of features. Property "k" names the layer the map styles it as.

Usage: python pipeline/basemap.py   (after download.py)
"""

import json
import math
import re
from collections import defaultdict
from pathlib import Path

import pyarrow.parquet as pq
import shapely
from shapely import STRtree
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw"
OUT = ROOT / "site" / "data"

CITY = shapely.box(12.98, 52.32, 13.80, 52.70)
M2_PER_DEG2 = 111320 * math.cos(math.radians(52.5)) * 111320  # at Berlin's latitude
MINOR_WATER = {
    "ditch", "stream", "drain", "swimming_pool", "spring", "wastewater", "basin", "pond",
}  # fmt: skip
ROAD_LAYER = {
    "motorway": "r0", "trunk": "r1", "primary": "r1", "secondary": "r1", "tertiary": "r2",
}  # fmt: skip

features = {"region": [], "city": []}


# ---- reading


def read(layer, keep=lambda row: True):
    table = pq.read_table(RAW / f"{layer}.parquet")
    shapes = shapely.from_wkb(table["geometry"].to_numpy(zero_copy_only=False))
    rows = table.drop(["geometry"]).to_pylist()
    return [(row, shape) for row, shape in zip(rows, shapes) if keep(row)]


def name(row):
    return (row["names"] or {}).get("primary")


def m2(shape):
    return shape.area * M2_PER_DEG2


def is_polygon(shape):
    return shape.geom_type.endswith("Polygon")


# ---- writing


def rounded(coords, digits):
    """Round coordinates and drop points that end up on top of the one before."""
    out = []
    for x, y, *_ in coords:
        point = [round(x, digits), round(y, digits)]
        if not out or out[-1] != point:
            out.append(point)
    return out


def geojson(shape, digits):
    kind = shape.geom_type
    if kind == "Polygon":
        holes = [rounded(ring.coords, digits) for ring in shape.interiors]
        rings = [rounded(shape.exterior.coords, digits), *[h for h in holes if len(h) > 3]]
        return {"type": kind, "coordinates": rings} if len(rings[0]) > 3 else None
    if kind == "LineString":
        line = rounded(shape.coords, digits)
        return {"type": kind, "coordinates": line} if len(line) > 1 else None
    if kind == "Point":
        return {"type": kind, "coordinates": rounded(shape.coords, digits)[0]}
    return None


def parts(shape):
    """Flatten any multi-geometry into its single shapes."""
    if shape.is_empty:
        return []
    if hasattr(shape, "geoms"):
        return [single for part in shape.geoms for single in parts(part)]
    return [shape]


def add(target, layer, shape, digits, **properties):
    for part in parts(shape):
        geometry = geojson(part, digits)
        if geometry:
            features[target].append(
                {"type": "Feature", "properties": {"k": layer, **properties}, "geometry": geometry}
            )


def add_polygons(target, layer, shape, digits, min_m2, min_hole_m2=None):
    for part in parts(shape):
        if part.geom_type != "Polygon" or m2(part) <= min_m2:
            continue
        if min_hole_m2 is not None:
            holes = [h for h in part.interiors if m2(shapely.Polygon(h)) > min_hole_m2]
            part = shapely.Polygon(part.exterior, holes)
        add(target, layer, part, digits)


# ---- simplifying


def closing(shapes, distance):
    """Join shapes that nearly touch, so a forest cut by paths reads as one forest."""
    grown = [shape.simplify(distance / 2).buffer(distance) for shape in shapes]
    return unary_union(grown).buffer(-distance)


def merged(rows, key):
    groups = defaultdict(list)
    for row, shape in rows:
        groups[key(row)].append(shape)
    for group, shapes in groups.items():
        yield group, linemerge(shapes) if len(shapes) > 1 else shapes[0]


def one_track(rows, distance):
    """Collapse parallel tracks: from the longest line down, keep only what is not yet covered."""
    lines = [part for _, shape in merged(rows, lambda row: 1) for part in parts(shape)]
    kept, covered = [], []
    for line in sorted(lines, key=lambda line: -line.length):
        rest = line
        if covered:
            near = STRtree(covered).query(line)
            if len(near):
                rest = line.difference(unary_union([covered[i] for i in near]))
        for part in parts(rest):
            if part.length > max(distance * 5, 0.0015):
                kept.append(part)
                covered.append(part.buffer(distance))
    return kept


# ---- layers


def add_land():
    divisions = read("divs")

    def land(state):
        found = [
            shape
            for row, shape in divisions
            if row["subtype"] == "region" and name(row) == state and row["class"] == "land"
        ]
        return max(found, key=lambda shape: shape.area)

    berlin = land("Berlin")
    area = unary_union([land("Brandenburg"), berlin]).buffer(0.0005)
    outline = area.simplify(0.0012)
    if area.geom_type == "Polygon":
        outline = shapely.Polygon(outline.exterior)
    add("region", "land", outline, 4)
    add("region", "berlin", berlin.simplify(0.0004), 4)
    return area


def add_water(wide):
    water = [
        shape for _, shape in read("water", lambda r: r["class"] not in MINOR_WATER)
        if is_polygon(shape)
    ]  # fmt: skip
    big = [shapely.make_valid(s) for s in water if m2(s) > 1.2e5 and s.intersects(wide)]
    add_polygons("region", "water", unary_union(big).simplify(0.0005), 4, 1.2e5)
    city = [shapely.make_valid(s) for s in water if m2(s) > 2500 and s.intersects(CITY)]
    add_polygons("city", "water", unary_union(city).intersection(CITY).simplify(0.00004), 5, 2500)


def add_green(area):
    forest = [s for _, s in read("land") if is_polygon(s) and s.intersects(area)]
    region = closing([s for s in forest if m2(s) > 2e5], 0.0012).simplify(0.0015)
    add_polygons("region", "forest", region, 4, 2.5e6, min_hole_m2=1.5e6)
    city = closing([s for s in forest if m2(s) > 1e4 and s.intersects(CITY)], 0.0002)
    add_polygons(
        "city", "forest", city.intersection(CITY).simplify(0.00012), 5, 4e4, min_hole_m2=2e4
    )
    parks = {"park", "cemetery", "recreation_ground"}
    for row, shape in read("landuse", lambda r: r["class"] in parks):
        if is_polygon(shape) and shape.intersects(CITY) and m2(shape) > 8000:
            label = {"n": name(row)} if name(row) and m2(shape) > 1.2e5 else {}
            add("city", "park", shapely.make_valid(shape).simplify(0.00006), 5, **label)


def rail_flags(row):
    return {value for flag in (row["rail_flags"] or []) for value in flag["values"]}


def is_main_line(row):
    """Passenger lines. Many are not tagged as such, so names help to tell them from sidings."""
    title, flags = name(row) or "", rail_flags(row)
    named = re.search(r"[Bb]ahn|Stettin|ring|RE\d|RB\d|Strecke|[Kk]reuz", title)
    siding = re.search(r"[Hh]afen|[Ii]ndustrie|Gleis|Anschlu|Museum|Park", title)
    passenger = "is_passenger" in flags or (flags != {"is_freight"} and named)
    return row["class"] == "standard_gauge" and passenger and not siding


def add_rail(wide):
    unused = {"is_abandoned", "is_disused", "is_under_construction"}
    rail = [(row, shape) for row, shape in read("rail") if not rail_flags(row) & unused]
    main = [(row, shape) for row, shape in rail if is_main_line(row) and shape.intersects(wide)]
    for line in one_track(main, 0.0007):
        add("region", "rail", line.simplify(0.0004), 4)

    def of_class(kind):
        return [(row, shape) for row, shape in rail if row["class"] == kind]

    for layer, rows, distance in (
        ("rail", main, 0.0006),
        ("ubahn", of_class("subway"), 0.00012),
        ("sbahn", of_class("light_rail"), 0.0004),
    ):
        for line in one_track([(r, s) for r, s in rows if s.intersects(CITY)], distance):
            add("city", layer, line.intersection(CITY).simplify(0.00004), 5)


def add_roads(wide, venues):
    big = read("roadbig")
    motorways = [
        (row, shape) for row, shape in big
        if row["class"] in ("motorway", "trunk") and shape.intersects(wide)
    ]  # fmt: skip
    for line in one_track(motorways, 0.0006):
        if line.length > 0.01:
            add("region", "mw", line.simplify(0.0006), 4)
    # Small streets are drawn only near venues. That keeps the file small enough for a phone.
    near = shapely.MultiPoint(venues).buffer(0.0085)
    roads = [(row, shape) for row, shape in big if shape.intersects(CITY)] + read("road")
    chosen = [(r, s) for r, s in roads if r["class"] in ROAD_LAYER or s.intersects(near)]
    for (layer, title), shape in merged(
        chosen, lambda r: (ROAD_LAYER.get(r["class"], "r3"), name(r) or "")
    ):
        for line in parts(shape):
            if not title and line.length < 0.0006 and layer == "r3":
                continue
            add("city", layer, line.simplify(0.00004), 5, **({"n": title} if title else {}))


def station_name(row):
    title = name(row)
    for noise in ("Berlin ", "Berlin-", " (tief)", " (Ostbahn)"):
        title = title.replace(noise, "")
    return title[2:] if title[:2] in ("S ", "U ") else title


def add_stations(area):
    seen = []
    for row, shape in read("stations", lambda r: r["class"] != "stop_position" and name(r)):
        point, title = shape.centroid, station_name(row)
        # One station often appears several times, once for each kind of train.
        if any(
            title == other and abs(p.x - point.x) < 0.008 and abs(p.y - point.y) < 0.005
            for other, p in seen
        ):
            continue
        seen.append((title, point))
        if point.within(CITY):
            add("city", "st", point, 5, n=title, u=int(row["class"] == "subway_station"))
        elif point.within(area):
            add("region", "st", point, 4, n=title)


def add_labels(area):
    for row, point in read("places"):
        title, people = name(row), row["population"] or 0
        town = row["subtype"] == "locality" and row["class"] in ("town", "city")
        if town and title != "Berlin" and row["country"] == "DE" and point.within(area):
            add("region", "town", point, 4, n=title, p=people)
        if row["subtype"] == "macrohood" and "-" not in title and point.within(CITY):
            add("city", "hood", point, 4, n=title, s=row["subtype"], p=people)


def build(venues):
    area = add_land()
    wide = area.buffer(0.05)
    add_water(wide)
    add_green(area)
    add_rail(wide)
    add_roads(wide, venues)
    add_stations(area)
    add_labels(area)
    return features


def main():
    places = json.loads((OUT / "places.json").read_text())
    for target, items in build([place["xy"] for place in places]).items():
        rows = (json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in items)
        path = OUT / f"{target}.json"
        path.write_text("[\n" + ",\n".join(rows) + "\n]")
        print(f"{path.name}: {len(items)} features, {path.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
