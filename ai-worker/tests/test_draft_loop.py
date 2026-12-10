from types import SimpleNamespace

import pytest

from draft_chapter import draft, find_problems
from gemini_client import ask
from critic import Critique
from test_chapter_checks import load


# Java's "valid" answer.
VALID = {"valid": True, "errors": [], "analysis": {"paths": 10, "survivalPercent": 20}}


# If Java finds errors, the critic must not be called at all: that call costs money and time.
def test_java_errors_skip_the_critic():
    def critic(client, chapter):
        raise AssertionError("The critic should not run")

    report = {"valid": False, "errors": ["Broken"], "analysis": None}
    assert find_problems(load("last-flight"), None, lambda c: report, critic) == ["Broken"]


# A low score must count as a problem.
def test_a_low_score_is_a_problem():
    critique = Critique(score=4, problems=["Card desk is boring"])
    problems = find_problems(load("last-flight"), None, lambda c: VALID, lambda cl, c: critique)
    assert problems == ["Card desk is boring"]


# A high score must pass.
def test_a_high_score_passes():
    critique = Critique(score=8, problems=[])
    assert find_problems(load("last-flight"), None, lambda c: VALID, lambda cl, c: critique) == []


# Problems found must go into the next attempt.
def test_problems_reach_the_next_attempt():
    prompts = []
    answers = [["Card desk is boring"], []]

    def write(client, prompt):
        prompts.append(prompt)
        return load("last-flight")

    draft("test", None, write, lambda chapter, client: answers.pop(0))
    assert "Card desk is boring" in prompts[1]


# When tries run out, a bad chapter must not be saved.
def test_stops_after_the_last_attempt():
    with pytest.raises(SystemExit):
        draft("test", None, lambda client, prompt: load("last-flight"), lambda c, cl: ["Still bad"])


# The Gemini answer must be turned into the schema.
def test_ask_reads_the_answer_into_the_model():
    answer = SimpleNamespace(output_text='{"score": 6, "problems": ["Too slow"]}')
    client = SimpleNamespace(interactions=SimpleNamespace(create=lambda **kwargs: answer))
    assert ask(client, "prompt", Critique).score == 6



# If a model is busy, the next model must be tried.
def test_ask_moves_to_the_next_model_when_one_is_busy():
    used = []
    answer = SimpleNamespace(output_text='{"score": 6, "problems": []}')

    def create(**kwargs):
        used.append(kwargs["model"])
        if len(used) == 1:
            raise RuntimeError("high demand")
        return answer

    client = SimpleNamespace(interactions=SimpleNamespace(create=create))
    assert ask(client, "prompt", Critique).score == 6
    assert len(used) == 2


# If no model answers, the program must stop with a clear message.
def test_ask_stops_when_every_model_is_busy():
    def create(**kwargs):
        raise RuntimeError("high demand")

    client = SimpleNamespace(interactions=SimpleNamespace(create=create))
    with pytest.raises(SystemExit):
        ask(client, "prompt", Critique)