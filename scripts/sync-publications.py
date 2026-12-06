"""Refresh the site's reviewed bibliography from the public arXiv Atom API."""
import json
import re
import time
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

FILE = Path(__file__).resolve().parents[1] / "src/data/publications.json"
AUTHOR = "Nishkal Rao"
NS = {"a": "http://www.w3.org/2005/Atom", "x": "http://arxiv.org/schemas/atom",
      "s": "http://a9.com/-/spec/opensearch/1.1/"}

def value(node, key):
    return " ".join((node.findtext(key, "", NS) or "").split())

def citation(entry):
    names = [value(author, "a:name") for author in entry.findall("a:author", NS)]
    if AUTHOR.casefold() not in {name.casefold() for name in names}:
        return None
    identifier = re.sub(r"v\d+$", "", urlsplit(value(entry, "a:id")).path.removeprefix("/abs/"))
    title, date = value(entry, "a:title"), value(entry, "a:published")[:10]
    if not re.fullmatch(r"(\d{4}\.\d{4,5}|[a-z.-]+/\d{7})", identifier) or not title or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        raise ValueError("Incomplete arXiv citation")
    journal = value(entry, "x:journal_ref")
    year = re.search(r"\b(?:19|20)\d{2}\b", journal)
    doi = value(entry, "x:doi")
    return dict(arxiv=identifier, title=title, authors=names, date=date,
                year=int(year[0] if year else date[:4]), venue=journal, doi=doi)

def refresh():
    papers, start, total = {}, 0, None
    while total is None or start < total:
        query = urlencode({"search_query": 'au:"Rao, Nishkal"', "start": start, "max_results": 100})
        request = Request("https://export.arxiv.org/api/query?" + query,
                          headers={"User-Agent": "NishkalRaoWebsite/1.0 (nrao17@jh.edu)"})
        with urlopen(request, timeout=45) as response:
            feed = ET.parse(response).getroot()
        count = int(value(feed, "s:totalResults"))
        if total is not None and total != count:
            raise ValueError("arXiv results changed during pagination")
        total = count
        entries = feed.findall("a:entry", NS)
        if not entries or int(value(feed, "s:startIndex")) != start:
            raise ValueError("Incomplete arXiv result page")
        for entry in entries:
            paper = citation(entry)
            if paper:
                if paper["arxiv"] in papers:
                    raise ValueError("Duplicate paper across arXiv result pages")
                papers[paper["arxiv"]] = paper
        start += len(entries)
        if start < total:
            time.sleep(3)
    old = json.loads(FILE.read_text())
    missing = {p["arxiv"] for p in old} - papers.keys()
    if missing or not papers:
        raise ValueError(f"Review missing arXiv records before removal: {sorted(missing)}")
    ordered = sorted(papers.values(), key=lambda p: (p["date"], p["arxiv"]), reverse=True)
    temporary = FILE.with_suffix(".tmp")
    temporary.write_text(json.dumps(ordered, indent=2, ensure_ascii=False) + "\n")
    temporary.replace(FILE)

if __name__ == "__main__":
    refresh()
