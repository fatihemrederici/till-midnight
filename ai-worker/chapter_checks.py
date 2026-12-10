# Java checks whether a chapter can be played.
# This file checks the strict rules of a good chapter: without asking an AI, with the same result every time.

# Most words in a card text and a choice label. Players skim, so cards stay short: about two lines on a phone.
MAX_TEXT_WORDS = 30
MAX_LABEL_WORDS = 8
# Highest share of cards that have no later effect.
MAX_FILLER_SHARE = 0.33
# How many cards after its cause a death must come. 1: the cause is at most on the card before.
MIN_DEATH_DELAY = 1


# The two choices of a card.
def sides(card):
    return [("left", card.left), ("right", card.right)]


# Collects every flag the chapter reads.
def read_flags(chapter):
    flags = set()
    # Card conditions, text variants and deaths.
    for card in chapter.cards:
        flags.update(flag.name for flag in card.when)
        for variant in card.variants:
            flags.update(flag.name for flag in variant.when)
        for _, choice in sides(card):
            for death in choice.deaths:
                flags.update(flag.name for flag in death.when)
            for variant in choice.variants:
                flags.update(flag.name for flag in variant.when)
    # Endings.
    for ending in chapter.endings:
        flags.update(flag.name for flag in ending.when)
    return flags


# Flag -> position of the first card that sets it.
def first_set_positions(chapter):
    positions = {}
    for index, card in enumerate(chapter.cards):
        for _, choice in sides(card):
            for flag in choice.set_flags:
                positions.setdefault(flag.name, index)
    return positions


# Flags that must be true in a condition. Only these can cause a death.
def true_flags(flags):
    return [flag.name for flag in flags if flag.value]


# Deaths must follow from an earlier choice: that is the core idea of the game.
def check_deaths(chapter):
    errors = []
    positions = first_set_positions(chapter)
    for index, card in enumerate(chapter.cards):
        for side, choice in sides(card):
            for death in choice.deaths:
                name = f"Card {card.id} {side} ({death.ending})"
                # Cause: a flag that must be true in the death's or the card's condition.
                # A condition like "emily: false" is not a cause, because it is also true for a player who does nothing.
                causes = true_flags(death.when) + true_flags(card.when)
                if not causes:
                    errors.append(f"{name}: kills the player with no earlier cause. Tie it to a flag set earlier.")
                # A death whose cause is on the card right before is not delayed.
                set_at = [positions[flag] for flag in causes if flag in positions]
                if set_at and index - min(set_at) < MIN_DEATH_DELAY:
                    errors.append(f"{name}: its cause is set too late. Set it on an earlier card.")
    return errors


# A trap that affects nothing is a trap without consequence.
# Other flags may go unused: careful choices with no cost set a flag for Java's "every choice has a cost" rule.
def check_traps(chapter):
    unused = set(chapter.traps) - read_flags(chapter)
    return [f"Trap {flag} is set but nothing ever uses it." for flag in sorted(unused)]


# Every death needs an omen: when Mind is low, the card text flickers into it.
def check_omens(chapter):
    return [
        f"Ending {ending.id}: a death needs an omen."
        for ending in chapter.endings
        if not ending.won and not ending.omen
    ]


# Cards with no later effect make the game hollow.
def check_filler(chapter):
    used = read_flags(chapter)
    filler = []
    for card in chapter.cards:
        # Does the card carry a death, or set a flag that is used?
        matters = any(
            choice.deaths or any(flag.name in used for flag in choice.set_flags)
            for _, choice in sides(card)
        )
        if not matters:
            filler.append(card.id)
    # A few rest cards are normal; if most are, something is wrong.
    if len(filler) > len(chapter.cards) * MAX_FILLER_SHARE:
        return [f"Too many cards change nothing later: {', '.join(filler)}."]
    return []


# Short texts that fit on a phone screen.
def check_lengths(chapter):
    errors = []
    for card in chapter.cards:
        texts = [card.text] + [variant.text for variant in card.variants]
        if any(len(text.split()) > MAX_TEXT_WORDS for text in texts):
            errors.append(f"Card {card.id}: text is longer than {MAX_TEXT_WORDS} words.")
        for side, choice in sides(card):
            if len(choice.label.split()) > MAX_LABEL_WORDS:
                errors.append(f"Card {card.id} {side}: label is longer than {MAX_LABEL_WORDS} words.")
    return errors


# Every ending and chapter needs its own title.
def check_titles(chapter):
    errors = []
    titles = [ending.title for ending in chapter.endings]
    for title in sorted({title for title in titles if titles.count(title) > 1}):
        errors.append(f"Two endings share the title {title}.")
    if chapter.title == "Till Midnight":
        errors.append("The chapter needs its own title, not the game's title.")
    return errors


# Runs every rule and returns the errors. An empty list means the rules hold.
def check_chapter(chapter):
    return (
        check_deaths(chapter)
        + check_traps(chapter)
        + check_omens(chapter)
        + check_filler(chapter)
        + check_lengths(chapter)
        + check_titles(chapter)
    )