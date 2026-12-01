"""Fetch a full country as regions from OpenStreetMap (ODbL).

Tiles a country into regions, fetches each from Overpass with retries and
long timeouts, merges into one atlas.

Run: python fetch_country.py <country_code>
Countries: uk, france, japan, usa, south_africa, drc
"""
import urllib.request, urllib.parse, json, math, time, sys
from pathlib import Path
from fetch_osm import extrude_footprint, build_mesh_from_way, combine
from atlaswriter import Mesh, write_atlas

REGIONS = {
    'uk': [
        ('London', 51.49, -0.15, 51.53, -0.10),
        ('Birmingham', 52.47, -1.92, 52.50, -1.88),
        ('Manchester', 53.47, -2.25, 53.50, -2.21),
        ('Edinburgh', 55.94, -3.20, 55.97, -3.16),
        ('Cardiff', 51.47, -3.18, 51.50, -3.14),
    ],
    'france': [
        ('Paris', 48.85, 2.28, 48.89, 2.35),
        ('Lyon', 45.75, 4.83, 45.78, 4.87),
        ('Marseille', 43.29, 5.36, 43.32, 5.40),
        ('Toulouse', 43.60, 1.43, 43.63, 1.47),
        ('Nice', 43.69, 7.26, 43.72, 7.30),
    ],
    'japan': [
        ('Tokyo', 35.68, 139.69, 35.72, 139.76),
        ('Osaka', 34.69, 135.49, 34.72, 135.53),
        ('Kyoto', 35.00, 135.76, 35.03, 135.80),
        ('Nagoya', 35.17, 136.90, 35.20, 136.94),
        ('Fukuoka', 33.59, 130.39, 33.62, 130.43),
    ],
    'usa': [
        ('NYC', 40.74, -74.01, 40.78, -73.97),
        ('LA', 34.04, -118.27, 34.08, -118.23),
        ('Chicago', 41.86, -87.64, 41.90, -87.60),
        ('Houston', 29.74, -95.37, 29.78, -95.33),
        ('Phoenix', 33.43, -112.09, 33.47, -112.05),
    ],
    'south_africa': [
        ('Johannesburg', -26.21, 28.04, -26.18, 28.08),
        ('Cape Town', -33.93, 18.42, -33.90, 18.46),
        ('Durban', -29.86, 31.02, -29.83, 31.06),
        ('Pretoria', -25.75, 28.19, -25.72, 28.23),
    ],
    'drc': [
        ('Kinshasa', -4.33, 15.30, -4.30, 15.34),
        ('Lubumbashi', -11.66, 27.47, -11.63, 27.51),
        ('Goma', -1.68, 29.22, -1.65, 29.26),
    ],
}


def fetch_region(min_lat, min_lon, max_lat, max_lon, retries=5):
    query = """
    [out:json];
    (
      way["building"]({min_lat},{min_lon},{max_lat},{max_lon});
      way["highway"]({min_lat},{min_lon},{max_lat},{max_lon});
    );
    out geom;
    """.replace('{min_lat}', str(min_lat)).replace('{min_lon}', str(min_lon)).replace('{max_lat}', str(max_lat)).replace('{max_lon}', str(max_lon))
    for attempt in range(retries):
        try:
            data = urllib.parse.urlencode({'data': query}).encode()
            req = urllib.request.Request('https://overpass-api.de/api/interpreter', data=data, headers={'User-Agent': 'KEV-Education/1.0'})
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read())
        except Exception as e:
            print(f'    attempt {attempt+1} failed: {e}')
            time.sleep(20 * (attempt + 1))
    return None


def fetch_country(code):
    regions = REGIONS.get(code, [])
    if not regions:
        print(f'Unknown country: {code}')
        return
    all_buildings = []
    all_roads = []
    for (label, min_lat, min_lon, max_lat, max_lon) in regions:
        print(f'  {label}...')
        data = fetch_region(min_lat, min_lon, max_lat, max_lon)
        if not data:
            print(f'    FAILED')
            continue
        for elem in data.get('elements', []):
            if elem['type'] != 'way':
                continue
            tags = elem.get('tags', {})
            if 'building' in tags:
                h = tags.get('height', '10')
                if isinstance(h, str) and 'm' in h:
                    h = h.replace('m', '').strip()
                try:
                    height = float(h)
                except (ValueError, TypeError):
                    height = 10.0
                verts, idx = extrude_footprint(elem.get('geometry', []), min_lat, min_lon, height)
                if verts:
                    all_buildings.append((verts, idx))
            elif 'highway' in tags:
                verts, idx = build_mesh_from_way(elem, min_lat, min_lon)
                if verts:
                    all_roads.append((verts, idx))
        print(f'    OK')
    meshes = []
    if all_buildings:
        v, idx = combine(all_buildings)
        meshes.append(Mesh(f'{code}_buildings', 'Buildings', 'building', v, idx))
    if all_roads:
        v, idx = combine(all_roads)
        meshes.append(Mesh(f'{code}_roads', 'Roads', 'road', v, idx))
    if meshes:
        write_atlas(code, meshes, version='KEV-Geo 1.0', out_species=f'geo-{code}',
                    source='OpenStreetMap (ODbL)', scope=f'{code} - {len(all_buildings)} buildings, {len(all_roads)} road segments',
                    center=True, floor_y=True)
        print(f'{code}: {len(all_buildings)} buildings, {len(all_roads)} roads')


if __name__ == '__main__':
    code = sys.argv[1] if len(sys.argv) > 1 else 'uk'
    fetch_country(code)
