# Java bir bölümün oynanabilir olup olmadığına bakar.
# Bu dosya ise iyi bir bölümün kesin kurallarına bakar: Yapay zekâya sormadan, her seferinde aynı sonuçla.

# Kart metninin ve seçim yazısının en fazla kelime sayısı. Yayındaki en uzun metinler telefona sığıyor, sınır onlar.
MAX_TEXT_WORDS = 50
MAX_LABEL_WORDS = 8
# Sonradan etkisi olmayan kartların en fazla oranı.
MAX_FILLER_SHARE = 0.33
# Ölüm, sebebi olan seçimden en az kaç kart sonra gelmeli. 1: Sebep en geç bir önceki kartta.
MIN_DEATH_DELAY = 1


# Bir kartın iki seçimi.
def sides(card):
    return [("left", card.left), ("right", card.right)]


# Bölümde okunan tüm işaretleri toplar.
def read_flags(chapter):
    flags = set()
    # Kart koşulları, metin değişkenleri ve ölümler.
    for card in chapter.cards:
        flags.update(flag.name for flag in card.when)
        for variant in card.variants:
            flags.update(flag.name for flag in variant.when)
        for _, choice in sides(card):
            for death in choice.deaths:
                flags.update(flag.name for flag in death.when)
            for variant in choice.variants:
                flags.update(flag.name for flag in variant.when)
    # Sonlar.
    for ending in chapter.endings:
        flags.update(flag.name for flag in ending.when)
    return flags


# İşaret -> onu ayarlayan ilk kartın sırası.
def first_set_positions(chapter):
    positions = {}
    for index, card in enumerate(chapter.cards):
        for _, choice in sides(card):
            for flag in choice.set_flags:
                positions.setdefault(flag.name, index)
    return positions


# Koşuldaki doğru olması gereken işaretler. Bir ölümün sebebi ancak bunlar olabilir.
def true_flags(flags):
    return [flag.name for flag in flags if flag.value]


# Ölümler önceki bir seçimin sonucu olmalı: Oyunun asıl fikri bu.
def check_deaths(chapter):
    errors = []
    positions = first_set_positions(chapter)
    for index, card in enumerate(chapter.cards):
        for side, choice in sides(card):
            for death in choice.deaths:
                name = f"Card {card.id} {side} ({death.ending})"
                # Sebep: Ölümün ya da kartın koşulunda doğru olması gereken bir işaret.
                # "emily: false" gibi bir koşul sebep sayılmaz, çünkü hiçbir şey yapmayan oyuncu için de doğrudur.
                causes = true_flags(death.when) + true_flags(card.when)
                if not causes:
                    errors.append(f"{name}: kills the player with no earlier cause. Tie it to a flag set earlier.")
                # Sebebi hemen önceki karttaysa ölüm gecikmeli sayılmaz.
                set_at = [positions[flag] for flag in causes if flag in positions]
                if set_at and index - min(set_at) < MIN_DEATH_DELAY:
                    errors.append(f"{name}: its cause is set too late. Set it on an earlier card.")
    return errors


# Hiçbir şeyi etkilemeyen tuzak, sonucu olmayan tuzak demektir.
# Diğer işaretler kullanılmasa da olur: Bedelsiz dikkatli seçimler, Java'nın "her seçimin bir bedeli olmalı" kuralı için bir işaret ayarlar.
def check_traps(chapter):
    unused = set(chapter.traps) - read_flags(chapter)
    return [f"Trap {flag} is set but nothing ever uses it." for flag in sorted(unused)]


# Her ölümün bir önsezisi olmalı: Akıl düşükken kart metni bir anlığına ona dönüşür.
def check_omens(chapter):
    return [
        f"Ending {ending.id}: a death needs an omen."
        for ending in chapter.endings
        if not ending.won and not ending.omen
    ]


# Sonradan hiçbir etkisi olmayan kartlar oyunu boşaltır.
def check_filler(chapter):
    used = read_flags(chapter)
    filler = []
    for card in chapter.cards:
        # Kart bir ölüm taşıyor mu, kullanılan bir işaret ayarlıyor mu?
        matters = any(
            choice.deaths or any(flag.name in used for flag in choice.set_flags)
            for _, choice in sides(card)
        )
        if not matters:
            filler.append(card.id)
    # Az sayıda dinlenme kartı normal, çoğu öyleyse sorun var.
    if len(filler) > len(chapter.cards) * MAX_FILLER_SHARE:
        return [f"Too many cards change nothing later: {', '.join(filler)}."]
    return []


# Telefon ekranına sığacak kısa metinler.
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


# Her sonun ve bölümün kendi adı olmalı.
def check_titles(chapter):
    errors = []
    titles = [ending.title for ending in chapter.endings]
    for title in sorted({title for title in titles if titles.count(title) > 1}):
        errors.append(f"Two endings share the title {title}.")
    if chapter.title == "Till Midnight":
        errors.append("The chapter needs its own title, not the game's title.")
    return errors


# Tüm kuralları çalıştırır ve hataları döndürür. Liste boşsa kurallar tamam.
def check_chapter(chapter):
    return (
        check_deaths(chapter)
        + check_traps(chapter)
        + check_omens(chapter)
        + check_filler(chapter)
        + check_lengths(chapter)
        + check_titles(chapter)
    )