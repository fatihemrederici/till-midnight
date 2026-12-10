from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel

# The model to use.
MODEL = "gemini-3.5-flash"

# The task given to Gemini.
PROMPT = """
You write cards for a swipe survival game where death comes back through small everyday choices.
The player is a night nurse who saw a disaster in a vision.
Write one tense card with a small everyday choice.
Keep the text under 25 words and each choice label under 4 words.
"""


# The shape of the card we expect. Like a Codable struct in Swift.
class Card(BaseModel):
    # Who speaks on the card.
    who: str
    # The card text.
    text: str
    # The swipe-left option.
    left_label: str
    # The swipe-right option.
    right_label: str


def main():
    # Load GEMINI_API_KEY from .env.
    load_dotenv()
    # The Gemini client finds the key itself.
    client = genai.Client()
    # Send the request and require the answer to match the schema.
    interaction = client.interactions.create(
        model=MODEL,
        input=PROMPT,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": Card.model_json_schema(),
        },
    )
    # Check the JSON and turn it into a Card. Raises an error if it does not match.
    card = Card.model_validate_json(interaction.output_text)
    # Print the card.
    print(card)


main()