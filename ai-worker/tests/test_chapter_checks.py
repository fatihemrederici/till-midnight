# JSON dosyaları için.
import json
# Dosya yolları için.
from pathlib import Path

# Testi çalıştıran araç.
import pytest

# Test edilen kurallar.
from chapter_checks import check_chapter
# Bölüm çeviricileri.
from chapter_models import Death, Flag, from_pack, to_pack

# Projedeki hikâyeler.
STORIES = Path(__file__).parent.parent.parent / "stories"


# Oyundaki bir bölümü okur.
def load(name):
    folder = STORIES / name
    rules = json.loads((folder / "story.json").read_text(encoding="utf-8"))
    english = json.loads((folder / "en.json").read_text(encoding="utf-8"))
    return from_pack(rules, english)


# Yayındaki bölümler kurallara uymalı. Yeni bölüm listeye eklenince o da denenir.
@pytest.mark.parametrize("name", ["first-day", "last-flight"])
def test_published_chapters_follow_the_rules(name):
    assert check_chapter(load(name)) == []


# Önceki seçime bağlı olmayan ölüm reddedilmeli.
def test_rejects_a_death_with_no_cause():
    chapter = load("last-flight")
    chapter.cards[0].left.deaths = [Death(ending="slip")]
    assert any("no earlier cause" in error for error in check_chapter(chapter))


# Sebebi kendisinden sonra gelen ölüm reddedilmeli: O ölüm hiç gerçekleşemez.
def test_rejects_a_death_before_its_cause():
    chapter = load("last-flight")
    chapter.cards[3].left.set_flags.append(Flag(name="fresh", value=True))
    chapter.cards[2].left.deaths = [Death(when=[Flag(name="fresh", value=True)], ending="slip")]
    assert any("set too late" in error for error in check_chapter(chapter))


# Sadece "olmamalı" diyen bir koşul sebep sayılmaz: Hiçbir şey yapmayan oyuncu için de doğrudur.
def test_a_false_flag_is_not_a_cause():
    chapter = load("last-flight")
    chapter.cards[0].left.deaths = [Death(when=[Flag(name="careful", value=False)], ending="slip")]
    assert any("no earlier cause" in error for error in check_chapter(chapter))


# Hiçbir şeyi etkilemeyen tuzak reddedilmeli.
def test_rejects_an_unused_trap():
    chapter = load("last-flight")
    chapter.traps.append("pointless")
    chapter.cards[0].left.set_flags.append(Flag(name="pointless", value=True))
    assert "Trap pointless is set but nothing ever uses it." in check_chapter(chapter)


# Önsezisi olmayan ölüm reddedilmeli.
def test_rejects_a_death_without_an_omen():
    chapter = load("last-flight")
    death = next(ending for ending in chapter.endings if not ending.won)
    death.omen = ""
    assert f"Ending {death.id}: a death needs an omen." in check_chapter(chapter)


# Paketten okuyup geri yazınca dosya birebir aynı çıkmalı. Biçim değişirse bu test ilk bozulan olur.
@pytest.mark.parametrize("name", ["first-day", "last-flight"])
def test_pack_round_trip_keeps_everything(name):
    folder = STORIES / name
    rules = json.loads((folder / "story.json").read_text(encoding="utf-8"))
    english = json.loads((folder / "en.json").read_text(encoding="utf-8"))
    pack = to_pack(from_pack(rules, english))
    assert pack["rules"] == rules
    assert pack["texts"]["en"] == english


# İki sonun aynı başlığı olmamalı.
def test_rejects_duplicate_titles():
    chapter = load("last-flight")
    chapter.endings[0].title = chapter.endings[1].title
    assert any("share the title" in error for error in check_chapter(chapter))