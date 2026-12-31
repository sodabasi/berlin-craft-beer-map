import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
from opening_hours import parse


def test_past_midnight_and_open_end():
    week = parse("Mo-Fr 17:00-01:00; Sa,Su 14:00+")
    assert week[0] == [[1020, 1500]]
    assert week[5] == week[6] == [[840, None]]


def test_later_rule_wins():
    week = parse("Mo-Su 12:00-22:00; Tu off")
    assert week[1] == []
    assert week[2] == [[720, 1320]]


def test_no_day_means_every_day():
    assert parse("10:00-23:30") == [[[600, 1410]]] * 7


def test_two_openings_and_midnight():
    assert parse("Fr 11:30-14:00, 17:00-00:00")[4] == [[690, 840], [1020, 1440]]


def test_range_over_the_weekend():
    assert [bool(day) for day in parse("Sa-Mo 12:00-20:00")] == [True, *[False] * 4, True, True]


def test_public_holidays_are_ignored():
    assert parse("Mo 12:00-20:00; PH off")[0] == [[720, 1200]]


def test_unreadable():
    with pytest.raises(ValueError):
        parse("by appointment")
