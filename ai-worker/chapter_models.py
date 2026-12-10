from typing import Literal

from pydantic import BaseModel

# The chapter file format, the version in docs/story-format.md.
FORMAT_VERSION = 2
# Places a card can happen in. When a meter runs out, the death is chosen by place.
Place = Literal["street", "home", "work"]
# Every chapter has the same two meters.
MeterId = Literal["mind", "body"]


# A flag condition or assignment: {"name": "emily", "value": true}.
class Flag(BaseModel):
    name: str
    value: bool


# A meter value or change: {"meter": "mind", "amount": -1}.
class MeterChange(BaseModel):
    meter: MeterId
    amount: int


# A choice that kills the player. If when holds, the game ends.
class Death(BaseModel):
    when: list[Flag] = []
    ending: str


# Text after a choice that depends on state. An earlier choice explains why the player survived.
class AfterVariant(BaseModel):
    when: list[Flag]
    after: str


# The result of swiping a card one way.
class Choice(BaseModel):
    label: str
    # Text shown on top of the next card.
    after: str = ""
    # The choice told in the past tense. The death screen builds its chain from it.
    past: str
    effects: list[MeterChange] = []
    set_flags: list[Flag] = []
    # The first death that holds ends the game.
    deaths: list[Death] = []
    variants: list[AfterVariant] = []


# Card text that depends on state.
class Variant(BaseModel):
    when: list[Flag]
    text: str


# A card.
class Card(BaseModel):
    id: str
    time: str
    place: Place
    emoji: str
    who: str
    text: str
    # Photo file. Empty in Gemini drafts; photos are added later.
    image: str = ""
    # When the clock shown really differs, for example a clock that runs fast.
    shown_time: str = ""
    when: list[Flag] = []
    variants: list[Variant] = []
    left: Choice
    right: Choice


# A meter's death in each place.
class PlaceEndings(BaseModel):
    street: str
    home: str
    work: str


# A meter. If it drops to zero, the game ends with a death chosen by the card's place.
class Meter(BaseModel):
    id: MeterId
    emoji: str
    label: str
    endings: PlaceEndings


# An ending.
class Ending(BaseModel):
    id: str
    won: bool
    when: list[Flag] = []
    title: str
    text: str
    hint: str
    # Omen shown for a moment on the card when Mind is low. Required for every death, empty for winning endings.
    omen: str = ""


# A whole chapter. This is the shape we ask Gemini for.
class Chapter(BaseModel):
    id: str
    title: str
    # Chapter-specific look, for example flight. Empty means the default look.
    theme: str = ""
    vision: list[str]
    wake: str
    start: list[MeterChange]
    max_meter: int
    meters: list[Meter]
    # Flags that are traps. Setting one plays a soft sound.
    traps: list[str] = []
    cards: list[Card]
    endings: list[Ending]


# Turns a list into a dict: [Flag("emily", True)] -> {"emily": True}.
def flags_to_dict(flags):
    return {flag.name: flag.value for flag in flags}


# Turns a dict into a list: {"emily": True} -> [Flag("emily", True)].
def dict_to_flags(values):
    return [Flag(name=name, value=value) for name, value in (values or {}).items()]


# Turns meter changes into a dict.
def changes_to_dict(changes):
    return {change.meter: change.amount for change in changes}


# Turns a dict into meter changes.
def dict_to_changes(values):
    return [MeterChange(meter=meter, amount=amount) for meter, amount in (values or {}).items()]


# Keeps only filled fields. Java expects a missing field instead of an empty one.
def without_empty(values):
    return {key: value for key, value in values.items() if value not in ("", {}, [], None)}


# The rule part of a choice.
def choice_rules(choice):
    return without_empty(
        {
            "effects": changes_to_dict(choice.effects),
            "set": flags_to_dict(choice.set_flags),
            "deaths": [
                without_empty({"when": flags_to_dict(death.when), "ending": death.ending})
                for death in choice.deaths
            ],
            "variants": [{"when": flags_to_dict(variant.when)} for variant in choice.variants],
        }
    )


# The text part of a choice.
def choice_text(choice):
    return without_empty(
        {
            "label": choice.label,
            "after": choice.after,
            "past": choice.past,
            "variants": [variant.after for variant in choice.variants],
        }
    )


# Turns a Chapter into the package Java expects: {"rules": ..., "texts": {"en": ...}}.
def to_pack(chapter):
    rules = without_empty(
        {
            "formatVersion": FORMAT_VERSION,
            "id": chapter.id,
            "theme": chapter.theme,
            "start": changes_to_dict(chapter.start),
            "maxMeter": chapter.max_meter,
            "meters": [
                {"id": m.id, "emoji": m.emoji, "endings": m.endings.model_dump()} for m in chapter.meters
            ],
            "traps": chapter.traps,
        }
    ) | {
        "cards": [
            without_empty(
                {
                    "id": card.id,
                    "time": card.time,
                    "shownTime": card.shown_time,
                    "place": card.place,
                    "emoji": card.emoji,
                    "image": card.image,
                    "when": flags_to_dict(card.when),
                    "variants": [{"when": flags_to_dict(v.when)} for v in card.variants],
                }
            )
            # left and right must always exist even if the choice has no effect, so they are added outside.
            | {"left": choice_rules(card.left), "right": choice_rules(card.right)}
            for card in chapter.cards
        ],
        # won must be written even when false, so it is added outside.
        "endings": [
            {"id": ending.id, "won": ending.won} | without_empty({"when": flags_to_dict(ending.when)})
            for ending in chapter.endings
        ],
    }
    english = {
        "title": chapter.title,
        "vision": chapter.vision,
        "wake": chapter.wake,
        "meters": {meter.id: meter.label for meter in chapter.meters},
        "cards": {
            card.id: without_empty(
                {
                    "who": card.who,
                    "text": card.text,
                    "variants": [variant.text for variant in card.variants],
                    "left": choice_text(card.left),
                    "right": choice_text(card.right),
                }
            )
            for card in chapter.cards
        },
        "endings": {
            ending.id: without_empty(
                {"title": ending.title, "text": ending.text, "hint": ending.hint, "omen": ending.omen}
            )
            for ending in chapter.endings
        },
    }
    return {"rules": rules, "texts": {"en": english}}


# Reads a choice from the package.
def choice_from_pack(rules, text):
    variants = zip(rules.get("variants", []), text.get("variants", []))
    return Choice(
        label=text["label"],
        after=text.get("after", ""),
        past=text["past"],
        effects=dict_to_changes(rules.get("effects")),
        set_flags=dict_to_flags(rules.get("set")),
        deaths=[
            Death(when=dict_to_flags(death.get("when")), ending=death["ending"])
            for death in rules.get("deaths", [])
        ],
        variants=[AfterVariant(when=dict_to_flags(v["when"]), after=t) for v, t in variants],
    )


# Turns an existing chapter into a Chapter. Used as an example for Gemini and in tests.
def from_pack(rules, english):
    cards = []
    for card in rules["cards"]:
        text = english["cards"][card["id"]]
        variants = zip(card.get("variants", []), text.get("variants", []))
        cards.append(
            Card(
                id=card["id"],
                time=card["time"],
                place=card["place"],
                emoji=card["emoji"],
                who=text["who"],
                text=text["text"],
                image=card.get("image", ""),
                shown_time=card.get("shownTime", ""),
                when=dict_to_flags(card.get("when")),
                variants=[Variant(when=dict_to_flags(v["when"]), text=t) for v, t in variants],
                left=choice_from_pack(card["left"], text["left"]),
                right=choice_from_pack(card["right"], text["right"]),
            )
        )
    endings = []
    for ending in rules["endings"]:
        text = english["endings"][ending["id"]]
        endings.append(
            Ending(
                id=ending["id"],
                won=ending["won"],
                when=dict_to_flags(ending.get("when")),
                title=text["title"],
                text=text["text"],
                hint=text["hint"],
                omen=text.get("omen", ""),
            )
        )
    return Chapter(
        id=rules["id"],
        title=english["title"],
        theme=rules.get("theme", ""),
        vision=english["vision"],
        wake=english["wake"],
        start=dict_to_changes(rules["start"]),
        max_meter=rules["maxMeter"],
        meters=[
            Meter(
                id=m["id"],
                emoji=m["emoji"],
                label=english["meters"][m["id"]],
                endings=PlaceEndings(**m["endings"]),
            )
            for m in rules["meters"]
        ],
        traps=rules.get("traps", []),
        cards=cards,
        endings=endings,
    )
