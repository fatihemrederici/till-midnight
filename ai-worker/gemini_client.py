# Models to try in order. If one is busy, the next is used.
MODELS = ["gemini-3.7-flash", "gemini-3.8-flash", "gemini-3.5-flash"]
# Most seconds to wait for an answer.
TIMEOUT_SECONDS = 240


# Tries the models in order and returns the first answer.
def call_gemini(client, prompt, schema):
    # Last error: shown if none of them answers.
    last_error = None
    for model in MODELS:
        try:
            # Send the request and require the answer to match the schema.
            return client.interactions.create(
                model=model,
                input=prompt,
                timeout=TIMEOUT_SECONDS,
                response_format={"type": "text", "mime_type": "application/json", "schema": schema},
            )
        except Exception as error:
            # Busy or timed out: print it and move to the next model.
            print(f"{model} failed: {str(error)[:120]}")
            last_error = error
    # All of them failed.
    raise SystemExit(f"Gemini is not answering right now. Try again later. Last error: {last_error}")


# Asks Gemini and turns the answer into the given schema. Raises an error if it does not match.
def ask(client, prompt, model_class):
    interaction = call_gemini(client, prompt, model_class.model_json_schema())
    # Check the answer and turn it into an object.
    return model_class.model_validate_json(interaction.output_text)