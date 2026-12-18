# Merge OSM XML tiles into one JSON: nodes {id:[lat,lon]}, ways [{id,tags,nodes}]
import sys, glob, json, xml.etree.ElementTree as ET
nodes, ways, rels = {}, {}, {}
for f in sorted(glob.glob(sys.argv[1] + "/*.osm")):
    root = ET.parse(f).getroot()
    for el in root:
        if el.tag == "node":
            nodes[el.get("id")] = [float(el.get("lat")), float(el.get("lon"))]
            t = {c.get("k"): c.get("v") for c in el if c.tag == "tag"}
            if t: rels.setdefault("_ntags", {})[el.get("id")] = t
        elif el.tag == "way":
            ways[el.get("id")] = {"id": el.get("id"), "tags": {c.get("k"): c.get("v") for c in el if c.tag == "tag"}, "nodes": [c.get("ref") for c in el if c.tag == "nd"]}
        elif el.tag == "relation":
            rels[el.get("id")] = {"id": el.get("id"), "tags": {c.get("k"): c.get("v") for c in el if c.tag == "tag"}, "members": [{"type": c.get("type"), "ref": c.get("ref"), "role": c.get("role")} for c in el if c.tag == "member"]}
ntags = rels.pop("_ntags", {})
json.dump({"nodes": nodes, "ways": list(ways.values()), "relations": list(rels.values()), "nodeTags": ntags}, open(sys.argv[2], "w"))
print(len(nodes), "nodes", len(ways), "ways", len(rels), "relations")
