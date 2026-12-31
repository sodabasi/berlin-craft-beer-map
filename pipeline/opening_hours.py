"""Parse the part of OpenStreetMap's opening_hours syntax that Berlin's bars actually use.

parse("Mo-Fr 17:00-01:00; Sa,Su 14:00+") returns one list per weekday, Monday first.
Each opening is [start, end] in minutes after midnight. An end past midnight goes over 1440,
and an open end ("14:00+") is None. A closed day is an empty list.
"""

import re

DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
_DAY = r"(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)"
_TIME = r"\d\d:\d\d(?:-\d\d:\d\d)?\+?"
_RULE = re.compile(
    rf"({_DAY}(?:-{_DAY})?(?:,\s?{_DAY}(?:-{_DAY})?)*)\s+(off|{_TIME}(?:,\s?{_TIME})*)"
)


def _minutes(clock):
    hours, minutes = clock.split(":")
    return int(hours) * 60 + int(minutes)


def _days(text):
    """Weekday numbers for "Mo-We,Sa". Ranges may wrap around, as in "Sa-Mo"."""
    found = set()
    for item in re.split(r",\s?", text):
        if "PH" in item:  # public holidays are not part of the weekly plan
            continue
        first, _, last = item.partition("-")
        start, end = DAYS.index(first), DAYS.index(last or first)
        found.update((start + step) % 7 for step in range((end - start) % 7 + 1))
    return found


def _opening(text):
    late = text.endswith("+")
    start, _, end = text.rstrip("+").partition("-")
    start = _minutes(start)
    if not end:
        return [start, None]
    end = _minutes(end)
    if end <= start:
        end += 1440
    return [start, end, 1] if late else [start, end]  # the 1 means "or later"


def parse(text):
    if not re.search(rf"\b{_DAY}\b", text):
        text = "Mo-Su " + text
    week = [[] for _ in DAYS]
    rules = list(_RULE.finditer(text))
    if not rules:
        raise ValueError(f"cannot read opening hours: {text!r}")
    for rule in rules:  # a later rule replaces an earlier one, as in OpenStreetMap
        times = [] if rule[2] == "off" else [_opening(t) for t in re.split(r",\s?", rule[2])]
        for day in _days(rule[1]):
            week[day] = times
    return week
