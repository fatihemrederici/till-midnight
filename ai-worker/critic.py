from pydantic import BaseModel

from gemini_client import ask

# The critic's task. Strict rules live in chapter_checks.py; this covers only what needs human judgement.
INSTRUCTIONS = """
You are a harsh story editor for Till Midnight, a swipe survival game where death comes back through small everyday choices.
Judge this chapter as a player would. Most drafts deserve a score below 7.

Look for:
- Tension: Does dread build through the night, or do cards feel like a list of chores?
- Fair deaths: Would a player say "of course, that spill" when they die, or feel cheated?
- Connections: Do early details come back later in a surprising way?
- Characters: Is anyone memorable? Does the player care who lives?
- Voice: Does the text sound like a person wrote it, with no stiff or translated phrases?
- Ending messages: Each hint should be one dry, sardonic line that mocks this exact death. It must not explain the solution.

Give a score from 1 to 10. List only concrete problems, each naming a card or ending id and saying how to fix it.

The chapter:
"""


# The shape of the critic's answer.
class Critique(BaseModel):
    score: int
    problems: list[str]


# Has the critic read the chapter.
def review(client, chapter):
    # Ask with the chapter added as text.
    return ask(client, INSTRUCTIONS + chapter.model_dump_json(), Critique)