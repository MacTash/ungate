"""Produce a reproducible, dependency-free ZIP that can be extracted and loaded unpacked."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
import json

root = Path(__file__).resolve().parent.parent
version = json.loads((root / "extension/manifest.json").read_text())["version"]
output = root / "dist" / f"open-knowledge-{version}.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for path in sorted((root / "extension").rglob("*")):
        if path.is_file():
            item = ZipInfo("open-knowledge/" + str(path.relative_to(root / "extension")), (2026, 1, 1, 0, 0, 0))
            item.compress_type = ZIP_DEFLATED
            item.external_attr = 0o644 << 16
            archive.writestr(item, path.read_bytes())
print(output)
