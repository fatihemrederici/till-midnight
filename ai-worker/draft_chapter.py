import json
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv
from google import genai

from chapter_checks import check_chapter
from chapter_models import Chapter, from_pack, to_pack
from critic import review
from gemini_client import ask

# Java's check endpoint.
VALIDATE_URL = "http://localhost:8080/internal/validate"
# Most times we ask Gemini to write. No endless loop and no big bill.
MAX_ATTEMPTS = 5
# Lowest score the critic must give.
MIN_SCORE = 7
# This file's folder and the project root.
HERE = Path(__file__).parent
STORIES = HERE.parent / "stories"

# The game's rules for Gemini.
INSTRUCTIONS = """
You write chapters for Till Midnight, a swipe survival game where death comes back through small everyday choices.
The player had a vision of a disaster, escaped it, and must survive until midnight.
Death comes back through small everyday choices that seem harmless when made.

Rules of the format:
- Every chapter has the same 2 meters: mind and body. A meter that reaches 0 ends the game.
  Each meter has one death ending for every place: street, home and work.
- Every card has a place: street, home or work. A meter that runs out on this card uses this place's death.
- Cards play in order. Card times never go backwards and end before midnight.
- Use 25 to 35 cards. Keep each card text under 25 words and each choice label under 7 words. Players skim: one or two short sentences, with the clue in plain sight.
- A choice can set flags. A later card, choice or death can check them with "when".
- A flag that sets up a later death is a trap. List every trap in "traps".
- A choice's deaths check the flags from before that choice. The first death that matches ends the game.
- Every death needs a flag that must be true, in its own "when" or in its card's "when". A false flag alone is no cause.
- Every choice needs a cost: it lowers a meter, sets a flag, or can kill.
  A careful choice that costs nothing sets a flag that remembers it, like "waitedLight".
- Usually the comfortable side sets a trap and the hard side costs a meter.
- Every id must be used consistently. Every ending must be reachable, and so must every card.
- At least one path must survive. Winning endings have won=true. The last winning ending has no "when".
- Every choice has "past": the choice told in the past tense, like "You took the lift". The death screen uses it.
- Every choice needs an "after" line unless it always kills the player. A death with a "when" needs one too, because the player can survive it.
- A choice's "variants" replace its "after" text by flags. Use them to show how an earlier choice saved the player.
- Every death ending has an "omen": a short line the player sees for a moment when Mind is low.
- Every hint is one dry, sardonic line that mocks this exact death. It must not explain the solution.
- Write like a person telling a tense story: short, natural, spoken sentences, never stiff or poetic.
- Use simple everyday English, level B1 to B2.
- Most cards must matter later. Give the chapter its own title and every ending its own title.
- Leave "image" empty. Photos are added later.
- When fixing problems, keep everything that already works. Change only what the checker lists.
- Use new characters and a new setting. Do not reuse the example's story.

Here is a complete example chapter:
"""


# Reads a JSON file.
def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


# Builds the prompt for Gemini. Adds the last attempt if it had errors.
def build_prompt(brief, example, previous, errors):
    # Base text: rules, example and task.
    prompt = f"{INSTRUCTIONS}\n{example}\n\nWrite a new chapter. Brief: {brief}\n"
    # If there are errors, ask for a fix.
    if errors:
        problems = "\n".join(f"- {error}" for error in errors)
        prompt += f"\nYour previous draft:\n{previous}\n\nThe checker found these problems. Fix all of them:\n{problems}\n"
    return prompt


# Asks Gemini for a chapter.
def write_chapter(client, prompt):
    # Ask with the chapter schema.
    return ask(client, prompt, Chapter)


# Has Java check the chapter and returns the report.
def validate(chapter):
    response = httpx.post(VALIDATE_URL, json=to_pack(chapter), timeout=60)
    report = response.json()
    # If Java returned an error instead of a report, save the draft and stop.
    if "valid" not in report:
        (HERE / "last_draft.json").write_text(chapter.model_dump_json(indent=2), encoding="utf-8")
        raise SystemExit(f"Java error {response.status_code}: {report}. Draft saved to last_draft.json")
    return report


# Writes a valid draft to the drafts folder. It enters the game only after your approval.
def save_draft(chapter):
    pack = to_pack(chapter)
    # The draft's folder.
    folder = HERE / "drafts" / chapter.id
    folder.mkdir(parents=True, exist_ok=True)
    # Rules and English text.
    (folder / "story.json").write_text(json.dumps(pack["rules"], ensure_ascii=False, indent=2), encoding="utf-8")
    (folder / "en.json").write_text(json.dumps(pack["texts"]["en"], ensure_ascii=False, indent=2), encoding="utf-8")
    return folder


# Finds a draft's problems: cheap strict checks first, the critic last.
def find_problems(chapter, client, check=validate, critique=review):
    # Can it be played? Java decides.
    report = check(chapter)
    if not report["valid"]:
        return report["errors"]
    print(f"Java: {report['analysis']['paths']} paths, {report['analysis']['survivalPercent']}% survive")
    # Does it follow the strict rules?
    errors = check_chapter(chapter)
    if errors:
        return errors
    # Is it good? The critic says.
    result = critique(client, chapter)
    print(f"Critic: {result.score}/10")
    if result.score < MIN_SCORE:
        return result.problems or [f"The critic gave this {result.score}/10. Make it more tense."]
    return []


# The write, check, fix loop.
def draft(brief, client, write=write_chapter, problems_of=find_problems):
    # Example chapter: first-day.
    example = from_pack(
        read_json(STORIES / "first-day" / "story.json"),
        read_json(STORIES / "first-day" / "en.json"),
    ).model_dump_json()
    # The last attempt and its problems.
    previous = ""
    errors = []
    # Try a limited number of times.
    for attempt in range(1, MAX_ATTEMPTS + 1):
        print(f"Attempt {attempt}: asking Gemini, this can take a few minutes...")
        # Gemini writes.
        chapter = write(client, build_prompt(brief, example, previous, errors))
        # Check the draft.
        errors = problems_of(chapter, client)
        # No problems: done.
        if not errors:
            return chapter
        # Carry the problems into the next attempt.
        previous = chapter.model_dump_json()
        print(f"{len(errors)} problems:")
        for error in errors[:10]:
            print(f"- {error}")
    # Out of tries: keep the draft out of the game but save it so you can read it.
    (HERE / "last_draft.json").write_text(previous, encoding="utf-8")
    raise SystemExit("No good chapter. The last try is in last_draft.json, so you can read it.")


def main():
    # The short brief given on the command line.
    brief = sys.argv[1]
    # Load the .env file.
    load_dotenv()
    client = genai.Client()
    # Make the draft.
    chapter = draft(brief, client)
    print(f"Saved to {save_draft(chapter)}")


# Run main only when the file is run directly, not when it is imported.
if __name__ == "__main__":
    main()