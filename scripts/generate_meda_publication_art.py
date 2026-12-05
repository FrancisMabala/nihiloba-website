"""Create the original, static Meda publication illustrations.

Run only while authoring assets; the Website serves the checked-in SVG files.
"""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / "public/images/meda"
DEFS = """<defs>
 <linearGradient id="cardboard" x2=".8" y2="1"><stop stop-color="#f3d09e"/><stop offset="1" stop-color="#ca9160"/></linearGradient>
 <linearGradient id="side" x2="1" y2="1"><stop stop-color="#bd8050"/><stop offset="1" stop-color="#99663f"/></linearGradient>
 <linearGradient id="green" x2="1" y2="1"><stop stop-color="#47745a"/><stop offset="1" stop-color="#183f36"/></linearGradient>
 <filter id="shadow" x="-30%" y="-50%" width="160%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>"""


def write(name: str, width: int, height: int, body: str) -> None:
    target = ROOT / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}" role="img">{DEFS}{body}</svg>\n',
        encoding="utf-8",
    )


def carton(x: int, y: int, w: int, h: int, depth: int) -> str:
    top = max(11, round(h * .24))
    return f"""<g stroke="#a8784c" stroke-width="1.3" stroke-linejoin="round">
      <path d="M{x} {y+top}l{depth} -{top}h{w}l-{depth} {top}Z" fill="#f7dcad"/>
      <path d="M{x+w} {y+top}l{depth} -{top}v{h}l-{depth} {top}Z" fill="url(#side)"/>
      <rect x="{x}" y="{y+top}" width="{w}" height="{h}" rx="2" fill="url(#cardboard)"/>
      <path d="M{x+w*.43:.1f} {y+top}l{depth} -{top}m-{depth} {top}v{h}" fill="none" stroke="#f9e6c6" stroke-width="{max(5,w*.10):.1f}"/>
      <path d="M{x+w*.43:.1f} {y+top}v{h}" fill="none" stroke="#b68557" stroke-opacity=".35"/>
      <path d="M{x+8} {y+top+h*.64:.1f}h{w*.20:.1f}m-{w*.20:.1f} 5h{w*.15:.1f}" stroke="#9b704d" stroke-opacity=".6"/>
    </g>"""


def suitcase(x: int, y: int, scale: float = 1) -> str:
    return f"""<g transform="translate({x} {y}) scale({scale})">
     <ellipse cx="60" cy="138" rx="56" ry="8" fill="#183f36" opacity=".11" filter="url(#shadow)"/>
     <path d="M48 18V4q0-5 5-5h18q5 0 5 5v14" fill="none" stroke="#29443d" stroke-width="5"/>
     <rect x="18" y="17" width="84" height="116" rx="18" fill="url(#green)" stroke="#173c34" stroke-width="3"/>
     <path d="M36 22v105M85 22v105" stroke="#9eb4a0" stroke-opacity=".48" stroke-width="4"/>
     <path d="M27 29q26-13 65 0" fill="none" stroke="#c6d6c1" stroke-opacity=".45" stroke-width="3"/>
     <rect x="47" y="49" width="26" height="7" rx="3" fill="#d5b277"/>
     <circle cx="35" cy="138" r="5" fill="#233a36"/><circle cx="85" cy="138" r="5" fill="#233a36"/>
    </g>"""


def duffel(x: int, y: int, scale: float = 1) -> str:
    return f"""<g transform="translate({x} {y}) scale({scale})">
      <ellipse cx="75" cy="112" rx="72" ry="8" fill="#17352f" opacity=".11" filter="url(#shadow)"/>
      <path d="M49 32q-3-21 26-21t26 21" fill="none" stroke="#684b36" stroke-width="8"/>
      <path d="M14 48q0-20 23-20h76q22 0 23 20l5 56H8Z" fill="#2a3835" stroke="#182824" stroke-width="3"/>
      <path d="M23 51h104M43 32l-7 73M108 32l7 73" stroke="#667b6e" stroke-width="3" opacity=".7"/>
      <path d="M10 61l-7 22 9 5M140 61l9 22-9 5" fill="none" stroke="#9b7955" stroke-width="5"/>
      <path d="M61 45h28" stroke="#d5b277" stroke-width="4"/>
    </g>"""


def backpack(x: int, y: int, scale: float = 1) -> str:
    return f"""<g transform="translate({x} {y}) scale({scale})">
      <ellipse cx="63" cy="127" rx="54" ry="7" fill="#17352f" opacity=".1" filter="url(#shadow)"/>
      <path d="M32 36Q20 9 40 4M91 36Q103 9 83 4" fill="none" stroke="#936b43" stroke-width="8"/>
      <path d="M29 40Q29 15 62 15T96 40l8 80H20Z" fill="#dcb886" stroke="#a67a4c" stroke-width="3"/>
      <path d="M32 55h60M30 79h65" stroke="#f9e5bf" stroke-width="3" opacity=".7"/>
      <rect x="38" y="77" width="49" height="31" rx="8" fill="#cba071" stroke="#a67a4c" stroke-width="2"/>
      <path d="M53 76v-9h19v9" fill="none" stroke="#9d7650" stroke-width="3"/>
      <path d="M52 93h21" stroke="#9d7650" stroke-width="3"/>
    </g>"""


for name, dimensions in {
    "small": (77, 65, 20), "medium": (100, 72, 24),
    "large": (120, 78, 28), "extra-large": (139, 84, 31),
}.items():
    w, h, depth = dimensions
    x = (200-w-depth)//2
    y = 124-h
    write(f"cartons/{name}.svg", 200, 160,
          f'<ellipse cx="100" cy="137" rx="{w*.7}" ry="8" fill="#8b6c48" opacity=".14" filter="url(#shadow)"/>'
          + carton(x, y, w, h, depth))

write("bagages/suitcase.svg", 200, 160, suitcase(40, 10))
write("bagages/travel-bag.svg", 200, 160, duffel(24, 23))
write("bagages/backpack.svg", 200, 160, backpack(38, 12))
write("bagages/carton.svg", 200, 160, carton(45, 50, 93, 73, 24))

write("categories/luggage.svg", 420, 190,
      '<ellipse cx="210" cy="170" rx="175" ry="14" fill="#d4c6a9" opacity=".35"/>'
      + duffel(25, 82, .64) + suitcase(174, 13, 1.07) + backpack(302, 70, .72))
write("categories/container.svg", 420, 190,
      '<ellipse cx="210" cy="169" rx="180" ry="13" fill="#d4c6a9" opacity=".35"/>'
      '<path d="M44 46l54-20h270v119l-54 21H44Z" fill="url(#green)" stroke="#173d34" stroke-width="3"/>'
      '<path d="M44 46h270v120H44Z" fill="#f6f3e8" stroke="#476055" stroke-width="4"/>'
      '<path d="M314 46l54-20v119l-54 21Z" fill="#2a604b"/>'
      '<path d="M324 43v118m11-122v118m11-123v118m11-123v118" stroke="#82a587" stroke-width="3"/>'
      + carton(89, 84, 87, 67, 22) + carton(180, 95, 78, 56, 20)
      + '<path d="M48 48v115m18-114v112" stroke="#7c9a83" stroke-width="4"/>')
write("categories/airport.svg", 420, 190,
      '<ellipse cx="215" cy="171" rx="172" ry="12" fill="#d4c6a9" opacity=".35"/>'
      '<path d="M47 64l143 17 70-52q10-8 22-8l15 3-56 70 99 30 27-12q12-5 20 2l-39 33-139-20-106-11-39 15-17-12 26-35-47-10Z" '
      'fill="#e3e7df" stroke="#3b6452" stroke-width="4" stroke-linejoin="round"/>'
      '<path d="M190 81l51 13m-153 6l121 27" stroke="#8aa993" stroke-width="3"/>'
      '<circle cx="261" cy="45" r="4" fill="#d2a35f"/>'
      + suitcase(254, 86, .51) + duffel(331, 107, .37))
