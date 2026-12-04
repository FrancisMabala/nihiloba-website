"""Fail-closed Website PR validation selection from the exact checkout diff."""

import argparse
import os
from pathlib import Path
import re
import subprocess
import json


ROOT = Path(__file__).resolve().parents[1]
SHA = re.compile(r"[0-9a-f]{40}")
CRITICAL = re.compile(
    r"auth|identity|login|account|payment|checkout|security|privacy|finance|money|"
    r"transaction|session|registration|relay|consent|legal|deletion|recovery|"
    r"verification|header|site-chrome|marketplace|navigation|config|provider|"
    r"profile|participation|job-search|form|wizard|initiation|proposal|request|"
    r"reservation|order|cart|basket|inventory|counter|publish|draft|booking|"
    r"admin|staff|permission|role|webhook|api|private|trust",
    re.I,
)
RISK_SOURCE = re.compile(
    r"\b(fetch|useSession|useAuth|useState|useEffect|onSubmit|localStorage|"
    r"sessionStorage|credentials|Authorization|DELETE|PUT|POST)\b|"
    r"/api/|/services/|\.\./services/|apiClient|private[_-]photo",
    re.I,
)


def presentation_path(path: str) -> bool:
    name = Path(path).name
    if CRITICAL.search(name):
        return False
    return (path.startswith("app/components/shida/") and path.count("/") == 3
            and path.endswith((".tsx", ".css"))) or (
            path.startswith("app/lib/") and path.count("/") == 2
            and name.endswith(("-copy.ts", "-copy.json", "-language.json")))


def select_scope(changes: list[tuple[str, str]], allow_docs: bool = True) -> str:
    if not allow_docs or not changes or any(status not in {"A", "M"} for status, _ in changes):
        return "full"
    paths = [path for _, path in changes]
    if all((path.startswith("docs/") and path.endswith(".md") and Path(path).name != "AGENTS.md")
           or path == "README.md" for path in paths):
        return "docs"
    # One changed presentation file gives the dependency selector an unambiguous
    # source. Mixed changes stay on the complete regression path.
    if len(paths) == 1 and presentation_path(paths[0]):
        return "focused"
    return "full"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--allow-docs", action="store_true")
    parser.add_argument("--preflight", action="store_true")
    args = parser.parse_args()
    if not SHA.fullmatch(args.base):
        raise SystemExit("Invalid exact PR base SHA")
    def git(*parts: str) -> str:
        return subprocess.check_output(["git", *parts], cwd=ROOT, text=True).strip()
    head = git("rev-parse", "HEAD")
    expected_head = os.environ.get("GITHUB_SHA", head)
    if head != expected_head:
        raise SystemExit("Checkout does not match the workflow's exact source SHA")
    if not SHA.fullmatch(head) or git("merge-base", args.base, head) != args.base:
        raise SystemExit("PR base is not an ancestor of the checked source")
    if git("diff", "--name-only", "HEAD"):
        raise SystemExit("Checkout has tracked changes")
    try:
        fields = subprocess.check_output(
            ["git", "diff", "--name-status", "-z", "--no-renames", args.base, head], cwd=ROOT
        ).decode("utf-8").split("\0")
        changes = list(zip(fields[:-1:2], fields[1:-1:2], strict=True))
    except (UnicodeError, ValueError):
        changes = []
    scope = select_scope(changes, args.allow_docs)
    if scope in {"docs", "focused"}:
        try:
            if git("rev-parse", "HEAD^1") != args.base or not SHA.fullmatch(git("rev-parse", "HEAD^2")):
                scope = "full"
        except subprocess.CalledProcessError:
            scope = "full"
    if scope in {"docs", "focused"}:
        for path in (path for _, path in changes):
            entry = subprocess.check_output(
                ["git", "--literal-pathspecs", "ls-tree", "-z", head, "--", path], cwd=ROOT
            )
            if not entry.startswith(b"100644 blob ") or not entry.endswith(b"\t" + path.encode() + b"\0"):
                scope = "full"
                break
    selected_count = 0
    if scope == "focused" and not args.preflight:
        if any(path.is_file() and path.name != ".env.example" for path in ROOT.glob(".env*")):
            raise SystemExit("Use a clean isolated checkout without dotenv files")
        path = changes[0][1]
        try:
            prior = subprocess.check_output(["git", "show", f"{args.base}:{path}"], cwd=ROOT, text=True)
            current = (ROOT / path).read_text(encoding="utf-8")
            if RISK_SOURCE.search(prior) or RISK_SOURCE.search(current):
                scope = "full"
        except (OSError, UnicodeError, subprocess.SubprocessError):
            scope = "full"
    if scope == "focused" and not args.preflight:
        executable = ROOT / "node_modules" / ".bin" / ("vitest.cmd" if os.name == "nt" else "vitest")
        try:
            safe_env = {key: value for key, value in os.environ.items() if key.upper() in {
                "PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "COMSPEC", "PATHEXT",
                "HOME", "USERPROFILE", "APPDATA", "LOCALAPPDATA"}}
            safe_env.update(CI="true", NEXT_TELEMETRY_DISABLED="1")
            result = subprocess.run([str(executable), "list", "--changed", args.base, "--json"],
                                    cwd=ROOT, env=safe_env, text=True, capture_output=True, check=True, timeout=120)
            selected = json.loads(result.stdout)
            selected_count = len(selected) if isinstance(selected, list) else 0
        except (OSError, ValueError, subprocess.SubprocessError):
            selected_count = 0
        if not selected_count:
            scope = "full"
    print(f"Website CI scope={scope}; changed={len(changes)}; affected_tests={selected_count}; head={head}; base={args.base}")
    with args.output.open("a", encoding="utf-8") as output:
        output.write(f"scope={scope}\n")


if __name__ == "__main__":
    main()
