# Seçeneği sınırlı alanlar için.
from typing import Literal

# Verinin kalıbını tanımlamak için.
from pydantic import BaseModel

# Bölüm dosyalarının biçimi. docs/story-format.md'deki sürüm.
FORMAT_VERSION = 2
# Kartın geçebileceği yerler. Gösterge biterse ölüm bu yere göre seçilir.
Place = Literal["street", "home", "work"]
# Her bölümde aynı iki gösterge var.
MeterId = Literal["mind", "body"]


# Bir işaret koşulu ya da ataması: {"name": "emily", "value": true}.
class Flag(BaseModel):
    name: str
    value: bool


# Bir göstergenin değeri ya da değişimi: {"meter": "mind", "amount": -1}.
class MeterChange(BaseModel):
    meter: MeterId
    amount: int


# Bir seçimin oyuncuyu öldürmesi. when tutarsa oyun biter.
class Death(BaseModel):
    when: list[Flag] = []
    ending: str


# Duruma göre değişen seçim sonrası metni. Önceki bir seçim, oyuncunun neden kurtulduğunu anlatır.
class AfterVariant(BaseModel):
    when: list[Flag]
    after: str


# Kartı bir yöne kaydırmanın sonucu.
class Choice(BaseModel):
    label: str
    # Bir sonraki kartın üstünde görünen metin.
    after: str = ""
    # Seçimin geçmiş zamanla anlatımı. Ölüm ekranı zinciri bununla kurar.
    past: str
    effects: list[MeterChange] = []
    set_flags: list[Flag] = []
    # İlk tutan ölüm oyunu bitirir.
    deaths: list[Death] = []
    variants: list[AfterVariant] = []


# Duruma göre değişen kart metni.
class Variant(BaseModel):
    when: list[Flag]
    text: str


# Bir kart.
class Card(BaseModel):
    id: str
    time: str
    place: Place
    emoji: str
    who: str
    text: str
    # Fotoğraf dosyası. Gemini taslaklarında boş kalır, fotoğraflar sonra eklenir.
    image: str = ""
    # Ekranda gösterilen saat gerçekten farklıysa, mesela ileri giden bir saat.
    shown_time: str = ""
    when: list[Flag] = []
    variants: list[Variant] = []
    left: Choice
    right: Choice


# Bir göstergenin her yerdeki ölümü.
class PlaceEndings(BaseModel):
    street: str
    home: str
    work: str


# Bir gösterge. Sıfıra inerse kartın yerine göre bir ölümle biter.
class Meter(BaseModel):
    id: MeterId
    emoji: str
    label: str
    endings: PlaceEndings


# Bir son.
class Ending(BaseModel):
    id: str
    won: bool
    when: list[Flag] = []
    title: str
    text: str
    hint: str
    # Akıl düşükken kartta bir anlığına görünen önsezi. Her ölümde olmalı, kazanan sonlarda boş.
    omen: str = ""


# Bir bölümün tamamı. Gemini'den istediğimiz kalıp bu.
class Chapter(BaseModel):
    id: str
    title: str
    # Bölüme özel görünüş, mesela flight. Boşsa varsayılan görünüş.
    theme: str = ""
    vision: list[str]
    wake: str
    start: list[MeterChange]
    max_meter: int
    meters: list[Meter]
    # Tuzak olan işaretler. Ayarlanınca hafif bir ses çalar.
    traps: list[str] = []
    cards: list[Card]
    endings: list[Ending]


# Listeyi sözlüğe çevirir: [Flag("emily", True)] -> {"emily": True}.
def flags_to_dict(flags):
    return {flag.name: flag.value for flag in flags}


# Sözlüğü listeye çevirir: {"emily": True} -> [Flag("emily", True)].
def dict_to_flags(values):
    return [Flag(name=name, value=value) for name, value in (values or {}).items()]


# Gösterge değişimlerini sözlüğe çevirir.
def changes_to_dict(changes):
    return {change.meter: change.amount for change in changes}


# Sözlüğü gösterge değişimlerine çevirir.
def dict_to_changes(values):
    return [MeterChange(meter=meter, amount=amount) for meter, amount in (values or {}).items()]


# Dolu olan alanları alır. Java boş alan yerine alanın hiç olmamasını bekliyor.
def without_empty(values):
    return {key: value for key, value in values.items() if value not in ("", {}, [], None)}


# Bir seçimin kural kısmı.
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


# Bir seçimin metin kısmı.
def choice_text(choice):
    return without_empty(
        {
            "label": choice.label,
            "after": choice.after,
            "past": choice.past,
            "variants": [variant.after for variant in choice.variants],
        }
    )


# Chapter nesnesini Java'nın beklediği pakete çevirir: {"rules": ..., "texts": {"en": ...}}.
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
            # Seçimin hiç etkisi olmasa da left ve right hep olmalı, bu yüzden dışarıda ekleniyor.
            | {"left": choice_rules(card.left), "right": choice_rules(card.right)}
            for card in chapter.cards
        ],
        # won false olsa da yazılmalı, bu yüzden dışarıda ekleniyor.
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


# Bir seçimi paketten okur.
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


# Mevcut bir bölümü Chapter nesnesine çevirir. Gemini'ye örnek göstermek ve test için kullanıyoruz.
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
