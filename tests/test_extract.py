"""Place and date extraction from chat messages and bare CLI places."""

from datetime import date

from hike_agent.extract import extract_hike_request

SATURDAY = date(2026, 11, 14)
SUNDAY = date(2026, 11, 15)
FRIDAY = date(2026, 11, 13)


def test_bare_place_is_left_alone():
    found = extract_hike_request("Boulder, Colorado", today=SATURDAY)
    assert found["place"] == "Boulder, Colorado"
    assert found["when"] == {}


def test_me_stays_a_place():
    found = extract_hike_request("me", today=SATURDAY)
    assert found["place"] == "me"
    assert found["when"] == {}


def test_near_place_and_this_weekend_on_saturday():
    found = extract_hike_request("hikes near Boulder this weekend", today=SATURDAY)
    assert found["place"] == "Boulder"
    assert found["when"]["start"] == "2026-11-14"
    assert found["when"]["end"] == "2026-11-15"
    assert "this weekend" in found["when"]["label"]


def test_city_and_state_survive_the_weekend_phrase():
    found = extract_hike_request("hikes near Boulder, Colorado this weekend", today=FRIDAY)
    assert found["place"] == "Boulder, Colorado"
    assert found["when"]["start"] == "2026-11-14"
    assert found["when"]["end"] == "2026-11-15"


def test_this_weekend_on_sunday_is_the_current_weekend():
    found = extract_hike_request("near Estes Park this weekend", today=SUNDAY)
    assert found["place"] == "Estes Park"
    assert found["when"]["start"] == "2026-11-14"
    assert found["when"]["end"] == "2026-11-15"


def test_next_weekend_is_the_following_saturday():
    found = extract_hike_request("hikes around Moab next weekend", today=SATURDAY)
    assert found["place"] == "Moab"
    assert found["when"]["start"] == "2026-11-21"
    assert found["when"]["end"] == "2026-11-22"


def test_named_date_and_in_phrase():
    found = extract_hike_request("hikes in Rocky Mountain National Park on November 20", today=SATURDAY)
    assert found["place"] == "Rocky Mountain National Park"
    assert found["when"]["start"] == "2026-11-20"
    assert found["when"]["end"] == "2026-11-20"


def test_tomorrow_moves_the_forecast_day():
    found = extract_hike_request("tomorrow in Yosemite Valley", today=SATURDAY)
    assert found["place"] == "Yosemite Valley"
    assert found["when"]["start"] == "2026-11-15"


def test_near_wins_over_an_earlier_in():
    found = extract_hike_request("hiking in the rain near Boulder this weekend", today=SATURDAY)
    assert found["place"] == "Boulder"


def test_near_me_exclamation_stays_near_me():
    found = extract_hike_request("near me!", today=SATURDAY)
    assert found["place"] == "me"


def test_day_hike_this_saturday_leaves_a_clean_place():
    found = extract_hike_request("day hike near Boulder, CO this Saturday", today=FRIDAY)
    assert found["place"] == "Boulder, CO"
    assert found["when"]["start"] == "2026-11-14"
    assert found["when"]["end"] == "2026-11-14"
    assert found["when"]["trip_length"] == "day hike"
    assert "this Saturday" in found["when"]["label"]


def test_next_weekday_and_overnight():
    found = extract_hike_request("overnight near Moab next Monday", today=SATURDAY)
    assert found["place"] == "Moab"
    assert found["when"]["start"] == "2026-11-23"
    assert found["when"]["trip_length"] == "overnight"


def test_verb_plus_relative_day_is_not_a_place():
    tomorrow = extract_hike_request("hike tomorrow", today=SUNDAY)
    assert tomorrow["place"] == ""
    assert tomorrow["when"]["start"] == "2026-11-16"

    today = extract_hike_request("hike today", today=SUNDAY)
    assert today["place"] == ""
    assert today["when"]["start"] == "2026-11-15"

    saturday = extract_hike_request("hike this Saturday", today=SUNDAY)
    assert saturday["place"] == ""
    assert saturday["when"]["start"] == "2026-11-21"
    assert "this Saturday" in saturday["when"]["label"]


def test_invalid_named_date_is_not_geocoded_as_hike():
    found = extract_hike_request("hike on February 30", today=SUNDAY)
    assert found["place"] == ""
    assert found["when"]["invalid"]


def test_invalid_iso_date_does_not_raise():
    found = extract_hike_request("hike on 2026-02-30", today=SUNDAY)
    assert found["place"] == ""
    assert found["when"]["invalid"] == "2026-02-30"
    leap = extract_hike_request("hike on 2026-13-01", today=SUNDAY)
    assert leap["when"]["invalid"] == "2026-13-01"


def test_numeric_and_day_month_dates_leave_a_clean_place():
    numeric = extract_hike_request("11/15/2026 near Boulder", today=date(2026, 11, 1))
    assert numeric["place"] == "Boulder"
    assert numeric["when"]["start"] == "2026-11-15"

    written = extract_hike_request("15 November 2026 near Boulder", today=date(2026, 11, 1))
    assert written["place"] == "Boulder"
    assert written["when"]["start"] == "2026-11-15"


def test_non_leap_day_is_invalid_and_a_leap_day_is_kept():
    missed = extract_hike_request("Feb 29 near Moab", today=date(2026, 11, 15))
    assert missed["place"] == "Moab"
    assert missed["when"]["invalid"]

    kept = extract_hike_request("Feb 29 near Moab", today=date(2024, 1, 1))
    assert kept["place"] == "Moab"
    assert kept["when"]["start"] == "2024-02-29"


def test_named_date_without_on_is_removed_from_the_place():
    found = extract_hike_request("Boulder May 5", today=SUNDAY)
    assert found["place"] == "Boulder"
    assert found["when"]["start"] == "2027-05-05"


def test_question_without_a_place_is_not_geocoded():
    tomorrow = extract_hike_request("what about tomorrow?", today=SUNDAY)
    assert tomorrow["place"] == ""
    assert tomorrow["when"]["start"] == "2026-11-16"

    icy = extract_hike_request("is the trail icy?", today=SUNDAY)
    assert icy["place"] == ""
    assert icy["when"] == {}


def test_question_can_still_name_a_place():
    found = extract_hike_request("what about Yosemite tomorrow?", today=SATURDAY)
    assert found["place"] == "Yosemite"
    assert found["when"]["start"] == "2026-11-15"


def test_bare_weekday_is_not_left_as_the_place():
    found = extract_hike_request("Saturday near Boulder", today=SUNDAY)
    assert found["place"] == "Boulder"
    assert found["when"]["start"] == "2026-11-21"
