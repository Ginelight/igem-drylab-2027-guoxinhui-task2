"""Bundle the local 3Dmol.js distribution and prepared PDB data into one HTML file."""

from pathlib import Path


ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
template = (ROOT / "template.html").read_text(encoding="utf-8")
viewer_js = (ROOT / "raw" / "3Dmol-min.js").read_text(encoding="utf-8")
data_json = (ROOT / "processed_data.json").read_text(encoding="utf-8")
license_text = (ROOT / "raw" / "3Dmol-LICENSE.txt").read_text(encoding="utf-8")

if any(template.count(token) != 1 for token in ("__3DMOL_SOURCE__", "__EMBEDDED_DATA__", "__3DMOL_LICENSE__")):
    raise ValueError("The HTML template placeholders are missing or duplicated")

# A closing script sequence inside bundled text would prematurely end the tag.
viewer_js = viewer_js.replace("</script", "<\\/script")
data_json = data_json.replace("</script", "<\\/script")
page = (template.replace("__3DMOL_SOURCE__", viewer_js)
                .replace("__EMBEDDED_DATA__", data_json)
                .replace("__3DMOL_LICENSE__", license_text.replace("-->", "--&gt;")))

output = PROJECT / "index.html"
output.write_text(page, encoding="utf-8")
print(f"Wrote {output} ({output.stat().st_size:,} bytes)")
