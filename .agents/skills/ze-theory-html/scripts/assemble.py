"""Wrap an agent-authored lesson fragment in the shared notebook shell."""
import argparse
import re
from datetime import date
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote

ROOT = Path(__file__).resolve().parents[4]
REFERENCE = ROOT / "design-prototype" / "gold-standard.html"
RUNTIME = "https://cdn.jsdelivr.net/gh/Zeyafix/itstep-pb@main/runtime/"
RAW = "https://raw.githubusercontent.com/Zeyafix"
ASSET = re.compile(r"""(?P<prefix>\s(?:src|href|poster)\s*=\s*)(?P<q>["'])(?:\./)?assets/(?P<name>.*?)(?P=q)""", re.I)


class LessonFragment(HTMLParser):
    """Find real resource attributes without rewriting lesson text or code samples."""

    def __init__(self, fragment: str, directory: Path, repo: Path):
        super().__init__()
        self.directory = directory
        self.repo = repo
        self.has_section = False
        self.lines = fragment.split("\n")
        self.changes = []
        self.feed(fragment)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag in {"main", "body", "html"}:
            raise ValueError("Supply only the contents of main")
        if tag == "section":
            self.has_section = True
        if not any(key in {"src", "href", "poster"} and value and
                   value.startswith(("assets/", "./assets/")) for key, value in attrs):
            return
        original = self.get_starttag_text()
        line, column = self.getpos()
        offset = sum(len(s) + 1 for s in self.lines[:line - 1]) + column
        self.changes.append((offset, len(original), ASSET.sub(self.remote_asset, original)))

    def remote_asset(self, match: re.Match) -> str:
        name = unquote(unescape(match["name"]))
        path = (self.directory / "assets" / name).resolve()
        if not path.is_relative_to(self.directory / "assets") or not path.is_file():
            raise ValueError(f"Missing or invalid lesson asset: {name}")
        url = f"{RAW}/{self.repo.name}/main/{quote(path.relative_to(self.repo).as_posix())}"
        return f'{match["prefix"]}"{url}"'

    def render(self) -> str:
        if not self.has_section:
            raise ValueError("Supply at least one section")
        result = "\n".join(self.lines)
        for offset, length, replacement in reversed(self.changes):
            result = result[:offset] + replacement + result[offset + length:]
        return result


def assemble(source: Path, fragment: str, title: str, year: int) -> str:
    repo = next((p for p in source.parents if p.name.startswith("itstep-pb-main-")), None)
    if not repo:
        raise ValueError("Expected the Markdown inside a public itstep-pb-main-* submodule")
    sections = LessonFragment(fragment, source.parent, repo).render()
    shell = REFERENCE.read_text(encoding="utf-8").replace("../runtime/", RUNTIME)
    before, after = shell.split('<main id="lesson" tabindex="-1">')
    _, footer = after.split("</main>")
    reference_title = before.split("<title>")[1].split("</title>")[0]
    before = before.replace(reference_title, escape(title))
    footer = re.sub(r"<time>\d{4}</time>", f"<time>{year}</time>", footer)
    return before + '<main id="lesson" tabindex="-1">\n' + sections.rstrip() + "\n    </main>" + footer


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("markdown", type=Path)
    parser.add_argument("fragment", type=Path, help="UTF-8 HTML contents of main")
    parser.add_argument("--title")
    parser.add_argument("--year", type=int, default=date.today().year)
    parser.add_argument("--replace", action="store_true", help="Update the existing sibling HTML")
    args = parser.parse_args()
    source = args.markdown.resolve()
    if not source.is_file() or source.suffix.lower() != ".md":
        parser.error("Expected an existing .md file")
    try:
        html = assemble(source, args.fragment.read_text(encoding="utf-8-sig"),
                        args.title or source.stem, args.year)
        output = source.with_suffix(".html")
        with output.open("w" if args.replace else "x", encoding="utf-8", newline="\n") as file:
            file.write(html)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(output)


if __name__ == "__main__":
    main()
