"""Download the Overture Maps layers that the base map is built from into raw/.

Usage: python pipeline/download.py
Reads the public Overture bucket on S3, no account needed. Takes a few minutes.
"""

import time
from pathlib import Path

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.parquet as pq
from pyarrow import fs

RELEASE = "overturemaps-us-west-2/release/2026-12-16.0"
RAW = Path(__file__).resolve().parent.parent / "raw"
REGION = (11.2, 51.3, 14.9, 53.6)  # Berlin and Brandenburg: west, south, east, north
CITY = (12.98, 52.32, 13.80, 52.70)
SHAPE = ["id", "geometry", "names", "subtype", "class", "bbox"]
SEGMENT = [*SHAPE, "rail_flags", "road_flags", "routes"]
field = pc.field

LAYERS = [
    # name, theme, type, area, filter, columns
    (
        "divs",
        "divisions",
        "division_area",
        REGION,
        field("subtype").isin(
            ["region", "county", "locality", "borough", "macrohood", "neighborhood"]
        ),
        ["id", "geometry", "names", "subtype", "class", "region", "country"],
    ),
    (
        "places",
        "divisions",
        "division",
        REGION,
        field("subtype").isin(["locality", "borough", "macrohood", "neighborhood"]),
        ["id", "geometry", "names", "subtype", "class", "population", "country"],
    ),
    ("water", "base", "water", REGION, None, SHAPE),
    (
        "landuse",
        "base",
        "land_use",
        REGION,
        field("class").isin(
            [
                "park",
                "cemetery",
                "forest",
                "nature_reserve",
                "grass",
                "allotments",
                "recreation_ground",
                "national_park",
                "airfield",
                "aerodrome",
            ]
        ),
        SHAPE,
    ),
    ("land", "base", "land", REGION, field("subtype").isin(["forest"]), SHAPE),
    (
        "stations",
        "base",
        "infrastructure",
        REGION,
        field("class").isin(
            [
                "railway_station",
                "railway_halt",
                "subway_station",
                "station",
                "stop_position",
                "light_rail_station",
            ]
        ),
        SHAPE,
    ),
    ("rail", "transportation", "segment", REGION, field("subtype") == "rail", SEGMENT),
    (
        "roadbig",
        "transportation",
        "segment",
        REGION,
        field("class").isin(["motorway", "trunk", "primary"]),
        SEGMENT,
    ),
    (
        "road",
        "transportation",
        "segment",
        CITY,
        field("class").isin(
            ["secondary", "tertiary", "residential", "living_street", "pedestrian", "unclassified"]
        ),
        SEGMENT,
    ),
]


def download(s3, name, theme, kind, box, where, columns):
    start = time.time()
    west, south, east, north = box
    data = ds.dataset(f"{RELEASE}/theme={theme}/type={kind}/", filesystem=s3, format="parquet")
    overlaps = (
        (field("bbox", "xmin") < east)
        & (field("bbox", "xmax") > west)
        & (field("bbox", "ymin") < north)
        & (field("bbox", "ymax") > south)
    )
    table = data.to_table(columns=columns, filter=overlaps if where is None else overlaps & where)
    pq.write_table(table, RAW / f"{name}.parquet")
    print(f"{name}: {table.num_rows} rows in {time.time() - start:.0f}s", flush=True)


if __name__ == "__main__":
    RAW.mkdir(exist_ok=True)
    bucket = fs.S3FileSystem(anonymous=True, region="us-west-2")
    for layer in LAYERS:
        download(bucket, *layer)
