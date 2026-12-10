import json
import sys
from pathlib import Path

import httpx

# Java's story check endpoint.
VALIDATE_URL = "http://localhost:8080/internal/validate"
# The game's languages.
LANGUAGES = ["en", "tr", "pl"]
# The stories folder one level above this file.
STORIES = Path(__file__).parent.parent / "stories"


# Reads a JSON file into a Python dict.
def read_json(path):
    # UTF-8 so Turkish and Polish letters survive.
    return json.loads(path.read_text(encoding="utf-8"))


# Collects a chapter's rules and languages into one package.
def load_pack(chapter):
    # The chapter folder, for example stories/first-day.
    folder = STORIES / chapter
    # The format Java expects: {"rules": ..., "texts": {"en": ..., "tr": ..., "pl": ...}}.
    return {
        "rules": read_json(folder / "story.json"),
        "texts": {language: read_json(folder / f"{language}.json") for language in LANGUAGES},
    }


def main():
    # The chapter name given on the command line, for example first-day.
    chapter = sys.argv[1]
    # Send the package to Java as JSON.
    response = httpx.post(VALIDATE_URL, json=load_pack(chapter))
    report = response.json()

    # If the chapter is valid, print the number of paths.
    if report["valid"]:
        print(f"{chapter} is valid: {report['analysis']['paths']} paths")
    # Otherwise print each error.
    else:
        print(f"{chapter} has problems:")
        for error in report["errors"]:
            print(f"- {error}")


main()