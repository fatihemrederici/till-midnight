# JSON dosyaları için.
import json
# Komut satırı değerleri için.
import sys
# Dosya yolları için.
from pathlib import Path

# Java'ya istek atmak için.
import httpx
# .env dosyasını okumak için.
from dotenv import load_dotenv
# Gemini paketi.
from google import genai

# Kesin kurallar.
from chapter_checks import check_chapter
# Bölüm kalıbı ve çeviriler.
from chapter_models import Chapter, from_pack, to_pack
# Eleştirmen ajan.
from critic import review
# Gemini çağrısı.
from gemini_client import ask

# Java'daki kontrol adresi.
VALIDATE_URL = "http://localhost:8080/internal/validate"
# Gemini'ye en fazla kaç kez yazdıracağız. Sonsuz döngü ve fatura olmasın.
MAX_ATTEMPTS = 5
# Eleştirmenden en az kaç puan almalı.
MIN_SCORE = 7
# Bu dosyanın klasörü ve projenin kökü.
HERE = Path(__file__).parent
STORIES = HERE.parent / "stories"

# Gemini'ye oyunun kuralları.
INSTRUCTIONS = """
You write chapters for Till Midnight, a swipe survival game where death comes back through small everyday choices.
The player had a vision of a disaster, escaped it, and must survive until midnight.
Death comes back through small everyday choices that seem harmless when made.

Rules of the format:
- Every chapter has the same 2 meters: mind and body. A meter that reaches 0 ends the game.
  Each meter has one death ending for every place: street, home and work.
- Every card has a place: street, home or work. A meter that runs out on this card uses this place's death.
- Cards play in order. Card times never go backwards and end before midnight.
- Use 25 to 35 cards. Keep each card text under 40 words and each choice label under 7 words.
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


# Bir JSON dosyasını okur.
def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


# Gemini'ye istek metnini hazırlar. Önceki deneme hatalıysa onu da ekler.
def build_prompt(brief, example, previous, errors):
    # Temel metin: Kurallar, örnek ve görev.
    prompt = f"{INSTRUCTIONS}\n{example}\n\nWrite a new chapter. Brief: {brief}\n"
    # Hata varsa düzeltmesini iste.
    if errors:
        problems = "\n".join(f"- {error}" for error in errors)
        prompt += f"\nYour previous draft:\n{previous}\n\nThe checker found these problems. Fix all of them:\n{problems}\n"
    return prompt


# Gemini'den bir bölüm ister.
def write_chapter(client, prompt):
    # Bölüm kalıbıyla sor.
    return ask(client, prompt, Chapter)


# Bölümü Java'ya kontrol ettirir ve raporu döndürür.
def validate(chapter):
    # İsteği gönder.
    response = httpx.post(VALIDATE_URL, json=to_pack(chapter), timeout=60)
    # Cevabı sözlüğe çevir.
    report = response.json()
    # Java rapor yerine hata döndürdüyse taslağı sakla ve dur.
    if "valid" not in report:
        (HERE / "last_draft.json").write_text(chapter.model_dump_json(indent=2), encoding="utf-8")
        raise SystemExit(f"Java error {response.status_code}: {report}. Draft saved to last_draft.json")
    # Raporu döndür.
    return report


# Geçerli taslağı drafts klasörüne yazar. Oyuna girmesi senin onayınla olur.
def save_draft(chapter):
    # Paket.
    pack = to_pack(chapter)
    # Taslağın klasörü.
    folder = HERE / "drafts" / chapter.id
    folder.mkdir(parents=True, exist_ok=True)
    # Kurallar ve İngilizce metin.
    (folder / "story.json").write_text(json.dumps(pack["rules"], ensure_ascii=False, indent=2), encoding="utf-8")
    (folder / "en.json").write_text(json.dumps(pack["texts"]["en"], ensure_ascii=False, indent=2), encoding="utf-8")
    return folder


# Bir taslağın sorunlarını bulur: Önce ucuz ve kesin kontroller, en son eleştirmen.
def find_problems(chapter, client, check=validate, critique=review):
    # Oynanabilir mi? Karar Java'nın.
    report = check(chapter)
    if not report["valid"]:
        return report["errors"]
    print(f"Java: {report['analysis']['paths']} paths, {report['analysis']['survivalPercent']}% survive")
    # Kesin kurallara uyuyor mu?
    errors = check_chapter(chapter)
    if errors:
        return errors
    # İyi mi? Bunu eleştirmen söyler.
    result = critique(client, chapter)
    print(f"Critic: {result.score}/10")
    if result.score < MIN_SCORE:
        return result.problems or [f"The critic gave this {result.score}/10. Make it more tense."]
    return []


# Yaz, kontrol ettir, hatayı düzelttir döngüsü.
def draft(brief, client, write=write_chapter, problems_of=find_problems):
    # Örnek bölüm: first-day.
    example = from_pack(
        read_json(STORIES / "first-day" / "story.json"),
        read_json(STORIES / "first-day" / "en.json"),
    ).model_dump_json()
    # Önceki deneme ve sorunları.
    previous = ""
    errors = []
    # Sınırlı sayıda dene.
    for attempt in range(1, MAX_ATTEMPTS + 1):
        print(f"Attempt {attempt}: asking Gemini, this can take a few minutes...")
        # Gemini yazar.
        chapter = write(client, build_prompt(brief, example, previous, errors))
        # Taslağı kontrol et.
        errors = problems_of(chapter, client)
        # Sorun yoksa iş bitti.
        if not errors:
            return chapter
        # Sorunları bir sonraki denemeye taşı.
        previous = chapter.model_dump_json()
        print(f"{len(errors)} problems:")
        for error in errors[:10]:
            print(f"- {error}")
    # Sınır doldu: Taslağı oyuna sokma ama okuyabilmen için sakla.
    (HERE / "last_draft.json").write_text(previous, encoding="utf-8")
    raise SystemExit("No good chapter. The last try is in last_draft.json, so you can read it.")


# Programın başladığı yer.
def main():
    # Komutta yazılan kısa tarif.
    brief = sys.argv[1]
    # .env dosyasını yükle.
    load_dotenv()
    # Gemini istemcisi.
    client = genai.Client()
    # Taslağı üret.
    chapter = draft(brief, client)
    # Kaydet.
    print(f"Saved to {save_draft(chapter)}")


# Dosya doğrudan çalıştırılınca main çalışsın, başka dosyadan yüklenince çalışmasın.
if __name__ == "__main__":
    main()