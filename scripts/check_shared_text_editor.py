"""Compare the vendored editor with the reviewed Business source offline."""
from pathlib import Path
import sys
import hashlib

root = Path(__file__).resolve().parents[1]
for filename in ("text-format-v1.ts", "text-editor-v1.tsx"):
    canonical = (Path(sys.argv[1]) / "lib" / filename).read_text(encoding="utf-8")
    if canonical != (root / "app/lib" / filename).read_text(encoding="utf-8"):
        raise SystemExit(f"Editor drift in {filename}")
    print(filename, hashlib.sha256(canonical.encode()).hexdigest())
