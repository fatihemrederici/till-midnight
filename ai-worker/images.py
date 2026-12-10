# Makes the card photos: writes the scenes, has an AI draw them, puts the chosen frame into the game.
#
#   python images.py scenes first-day            Gemini writes the missing scenes. You can read and edit the file.
#   python images.py draw first-day              Draws 2 drafts per card. Existing drafts are left alone.
#   python images.py draw first-day bus --takes 3
#   python images.py pick first-day bus=2 midnight=1@120,520,792,1024
#                                                Develops the chosen draft and puts it in the game. After @ is a crop box.

import argparse
import base64
import json
import os
import re
from pathlib import Path

import httpx
from dotenv import load_dotenv
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
from pydantic import BaseModel

# This file's folder and the project root.
HERE = Path(__file__).parent
STORIES = HERE.parent / "stories"
# Scene descriptions for the cards. In their own file so they can be edited by hand.
SCENES = HERE / "scenes"
# Raw drafts. They do not go to GitHub.
DRAFTS = HERE / "drafts" / "images"

# The drawing model on Cloudflare.
FLUX_URL = "https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/@cf/black-forest-labs/flux-1-schnell"
# The shared style of every photo, so all chapters look like the same album.
STYLE = (
    "Black and white documentary photograph, 1970s 35mm film, heavy film grain, high contrast, "
    "slightly underexposed. No text, no logos, no readable signs, no faces visible."
)
# Most drafts per card, so the bill stays small.
MAX_TAKES = 4
# Width of a photo in the game. Sharp on a large desktop screen too.
SIDE = 1400

# The task for Gemini to write scenes.
SCENE_INSTRUCTIONS = """
You describe photos for the cards of Till Midnight, a swipe survival game where death comes back through small everyday choices.
Each card gets one black and white photo of the moment it shows.
For every card below, write one scene in one or two plain sentences: the place, a few concrete objects, the light.
Hint at the danger with an object, never show the death itself.
Show people only from behind, as hands, or as blurred shapes. Never show faces.
No readable text, no screens with words, and no clocks showing a time, because the image model draws them wrong.

The cards:
"""


# The shape of Gemini's answer.
class Scene(BaseModel):
    card: str
    scene: str


class Scenes(BaseModel):
    scenes: list[Scene]


# Reads the chapter's rules.
def load_story(chapter):
    return json.loads((STORIES / chapter / "story.json").read_text(encoding="utf-8"))


# The chapter's scene file. Empty if missing.
def load_scenes(chapter):
    path = SCENES / f"{chapter}.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


# Writes the scenes in card order so the file stays readable.
def save_scenes(chapter, scenes):
    order = [card["id"] for card in load_story(chapter)["cards"]]
    ordered = {card: scenes[card] for card in order if card in scenes}
    SCENES.mkdir(exist_ok=True)
    text = json.dumps(ordered, indent=2, ensure_ascii=False) + "\n"
    (SCENES / f"{chapter}.json").write_text(text, encoding="utf-8")


# Asks Gemini for scenes of cards that have none. Existing ones are left alone.
def write_scenes(client, chapter, asker=None):
    # Tests can pass a fake Gemini. The real client is loaded only here.
    if asker is None:
        from gemini_client import ask as asker
    scenes = load_scenes(chapter)
    english = json.loads((STORIES / chapter / "en.json").read_text(encoding="utf-8"))["cards"]
    # Who speaks and what the text is on cards without a scene.
    missing = {
        card["id"]: {"who": english[card["id"]]["who"], "text": english[card["id"]]["text"]}
        for card in load_story(chapter)["cards"]
        if card["id"] not in scenes
    }
    if not missing:
        return []
    answer = asker(client, SCENE_INSTRUCTIONS + json.dumps(missing, ensure_ascii=False), Scenes)
    # Card ids Gemini made up are skipped.
    added = [scene for scene in answer.scenes if scene.card in missing]
    for scene in added:
        scenes[scene.card] = scene.scene
    save_scenes(chapter, scenes)
    return [scene.card for scene in added]


# Draws drafts for cards. Existing drafts are left alone, so an interrupted run picks up where it stopped.
def draw(chapter, cards, takes, post=httpx.post):
    if not 1 <= takes <= MAX_TAKES:
        raise SystemExit(f"Takes must be between 1 and {MAX_TAKES}.")
    scenes = load_scenes(chapter)
    # A card without a scene cannot be drawn.
    lost = [card for card in cards if card not in scenes]
    if lost:
        raise SystemExit(f"No scene for {', '.join(lost)}. Run: python images.py scenes {chapter}")
    # Keys are read only from the environment and never written anywhere.
    url = FLUX_URL.format(account=os.environ["CLOUDFLARE_ACCOUNT_ID"])
    headers = {"Authorization": f"Bearer {os.environ['CLOUDFLARE_API_TOKEN']}"}
    folder = DRAFTS / chapter
    folder.mkdir(parents=True, exist_ok=True)
    made = []
    for card in cards:
        for take in range(1, takes + 1):
            path = folder / f"{card}-{take}.jpg"
            if path.exists():
                continue
            answer = post(url, headers=headers, json={"prompt": f"{STYLE} {scenes[card]}", "steps": 8}, timeout=120)
            body = answer.json()
            # The error message holds no keys, so it can be printed.
            if not body.get("success"):
                raise SystemExit(f"Cloudflare refused {card}-{take} ({answer.status_code}): {body.get('errors')}")
            path.write_bytes(base64.b64decode(body["result"]["image"]))
            made.append(path)
            print(f"drew {path.relative_to(HERE)}", flush=True)
    return made


# Turns a raw draft into the game's old sepia print.
def develop(raw, crop=None):
    # The whole square draft, or only the chosen box. Either way the photo is SIDE wide.
    image = ImageOps.grayscale(raw.crop(crop) if crop else raw)
    width, height = image.size
    size = (SIDE, round(SIDE * height / width))
    image = image.resize(size, Image.LANCZOS)
    # Bring back the edges lost in the resize.
    image = image.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    # A little harder light.
    image = ImageEnhance.Contrast(image).enhance(1.15)
    # Fine film grain at full size, so it stays sharp on a big screen.
    grain = Image.effect_noise(size, 40).filter(ImageFilter.GaussianBlur(0.4))
    image = Image.blend(image, grain, 0.035)
    # An oval shadow that darkens the edges.
    width, height = size
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).ellipse((-width * 0.05, -height * 0.05, width * 1.05, height * 1.05), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(SIDE * 0.11))
    image = Image.composite(image, ImageEnhance.Brightness(image).enhance(0.6), mask)
    # Paint black as dark brown and white as old paper.
    return ImageOps.colorize(image, black="#1a0f0c", white="#efe4cf", mid="#8a7560")


# Splits a pick like "midnight=1@120,520,792,1024" into card, draft and crop box.
def parse_pick(text):
    match = re.fullmatch(r"([a-z0-9-]+)=(\d+)(?:@(\d+),(\d+),(\d+),(\d+))?", text)
    if not match:
        raise SystemExit(f"Cannot read '{text}'. Write it like bus=2 or midnight=1@120,520,792,1024")
    card, take, *box = match.groups()
    crop = tuple(int(number) for number in box) if box[0] else None
    return card, int(take), crop


# Develops the chosen drafts, puts them in the game and writes the photo name on the cards.
def pick(chapter, choices):
    story = load_story(chapter)
    cards = {card["id"]: card for card in story["cards"]}
    images = STORIES / chapter / "images"
    images.mkdir(exist_ok=True)
    for text in choices:
        card, take, crop = parse_pick(text)
        if card not in cards:
            raise SystemExit(f"{chapter} has no card called {card}.")
        draft = DRAFTS / chapter / f"{card}-{take}.jpg"
        if not draft.exists():
            raise SystemExit(f"Missing draft {draft.relative_to(HERE)}. Run: python images.py draw {chapter} {card}")
        develop(Image.open(draft), crop).save(images / f"{card}.jpg", quality=74, progressive=True, optimize=True)
        cards[card]["image"] = f"{card}.jpg"
        print(f"picked {card}-{take}")
    # The story file is written the way Java expects, with no trailing newline.
    (STORIES / chapter / "story.json").write_text(json.dumps(story, indent=2, ensure_ascii=False), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Make photos for the cards of a chapter.")
    commands = parser.add_subparsers(dest="command", required=True)
    scenes = commands.add_parser("scenes", help="Let Gemini describe cards that have no scene yet.")
    scenes.add_argument("chapter")
    drawing = commands.add_parser("draw", help="Draw drafts with FLUX on Cloudflare.")
    drawing.add_argument("chapter")
    drawing.add_argument("cards", nargs="*", help="Only these cards. Empty means every card.")
    drawing.add_argument("--takes", type=int, default=2)
    picking = commands.add_parser("pick", help="Put chosen drafts into the game.")
    picking.add_argument("chapter")
    picking.add_argument("choices", nargs="+", help="Like bus=2 or midnight=1@120,520,792,1024")
    args = parser.parse_args()
    # Keys come from the .env file in this folder.
    load_dotenv(HERE / ".env")
    if args.command == "scenes":
        from google import genai

        added = write_scenes(genai.Client(), args.chapter)
        print(f"wrote {len(added)} scenes. Read scenes/{args.chapter}.json before drawing.")
    elif args.command == "draw":
        cards = args.cards or [card["id"] for card in load_story(args.chapter)["cards"]]
        made = draw(args.chapter, cards, args.takes)
        print(f"drew {len(made)} drafts in drafts/images/{args.chapter}/")
    else:
        pick(args.chapter, args.choices)


if __name__ == "__main__":
    main()
