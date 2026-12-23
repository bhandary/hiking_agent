"""The chat graph turns the thread into the planner's reply."""

from datetime import date
import json

from langchain_core.messages import AIMessage, HumanMessage

from hike_agent.chat_graph import build_chat_graph, hike_request_from_messages, latest_human_text

FRIDAY = date(2026, 11, 13)


def test_latest_human_text_skips_the_assistant():
    messages = [
        {"role": "user", "content": "hikes near Boulder"},
        {"type": "ai", "content": "earlier plan"},
    ]
    assert latest_human_text(messages) == "hikes near Boulder"


def test_chat_graph_extracts_the_place_and_returns_the_plan():
    seen = {}

    def plan(query, *, when=None, **kwargs):
        seen["query"] = query
        seen["when"] = when
        return {"recommendation": f"Plan for {query}."}

    graph = build_chat_graph(plan)
    state = graph.invoke(
        {"messages": [HumanMessage(content="hikes near Boulder this weekend")]},
    )
    assert seen["query"] == "Boulder"
    assert seen["when"]["start"]
    assert "this weekend" in seen["when"]["label"]
    reply = state["messages"][-1]
    assert reply.type == "ai"
    assert reply.content == "Plan for Boulder."


def test_follow_up_without_a_place_keeps_the_earlier_place_and_new_date():
    seen = {}

    def plan(query, *, when=None, **kwargs):
        seen["query"] = query
        seen["when"] = when
        seen["timezone"] = kwargs.get("timezone")
        return {"recommendation": f"Plan for {query}."}

    graph = build_chat_graph(plan)
    graph.invoke(
        {
            "timezone": "America/Denver",
            "messages": [
                HumanMessage(content="hikes near Boulder this weekend"),
                AIMessage(content="Plan for Boulder."),
                HumanMessage(content="what about tomorrow?"),
            ],
        },
    )
    assert seen["query"] == "Boulder"
    assert seen["when"]["start"]
    assert "tomorrow" in seen["when"]["label"]
    assert seen["timezone"] == "America/Denver"


def test_follow_up_without_a_date_keeps_the_earlier_day(monkeypatch):
    monkeypatch.setattr("hike_agent.extract.today_in", lambda _tz: FRIDAY)
    found = hike_request_from_messages(
        [
            {"role": "user", "content": "day hike near Boulder, CO this Saturday"},
            {"type": "ai", "content": "Plan for Boulder, CO."},
            {"role": "user", "content": "is the trail icy?"},
        ],
        timezone="America/Denver",
    )
    assert found["place"] == "Boulder, CO"
    assert found["when"]["start"] == "2026-11-14"
    assert found["when"]["trip_length"] == "day hike"


def test_a_new_place_does_not_keep_the_old_date(monkeypatch):
    monkeypatch.setattr("hike_agent.extract.today_in", lambda _tz: FRIDAY)
    found = hike_request_from_messages(
        [
            HumanMessage(content="hikes near Boulder this Saturday"),
            HumanMessage(content="Yosemite Valley"),
        ],
        timezone="America/Los_Angeles",
    )
    assert found["place"] == "Yosemite Valley"
    assert found["when"] == {}


def test_invalid_follow_up_date_is_not_replaced_by_the_earlier_day(monkeypatch):
    monkeypatch.setattr("hike_agent.extract.today_in", lambda _tz: FRIDAY)
    found = hike_request_from_messages(
        [
            HumanMessage(content="hikes near Boulder this Saturday"),
            HumanMessage(content="hike on February 30"),
        ],
        timezone="America/Los_Angeles",
    )
    assert found["when"]["invalid"]
    assert found["place"] == ""


def test_request_dates_use_the_supplied_today(monkeypatch):
    monkeypatch.setattr("hike_agent.extract.today_in", lambda _tz: FRIDAY)
    found = hike_request_from_messages(
        [
            HumanMessage(content="near Moab"),
            HumanMessage(content="tomorrow"),
        ],
        timezone="America/Denver",
    )
    assert found["place"] == "Moab"
    assert found["when"]["start"] == "2026-11-14"


def test_chat_graph_prepends_a_hike_plan_block_when_parks_or_weather_exist():
    def plan(query, **_kwargs):
        return {
            "query": query,
            "place": {"label": "Boulder, Colorado", "name": "Boulder"},
            "parks": {
                "parks": [
                    {
                        "name": "Rocky Mountain National Park",
                        "description": "Alpine lakes.",
                        "designation": "National Park",
                        "url": "https://www.nps.gov/romo/",
                        "image_url": "https://www.nps.gov/romo/photo.jpg",
                        "image_alt": "Bear Lake",
                        "nps_verified": True,
                        "trails": ["Bear Lake Trail"],
                        "trail_details": [
                            {
                                "name": "Bear Lake Trail",
                                "difficulty": None,
                                "distance": None,
                                "elevationGain": None,
                                "duration": "1 hour",
                            }
                        ],
                    }
                ]
            },
            "conditions": {
                "source": "open-meteo+nws",
                "summary": "Today's forecast: Partly cloudy.",
                "risk": "ok",
                "average_temperature_c": 12,
                "max_precipitation_probability": 10,
                "weather_description": "Partly cloudy",
                "alerts": [],
                "safety_notes": ["Check locally."],
            },
            "recommendation": "Hike Bear Lake Trail.",
        }

    graph = build_chat_graph(plan)
    state = graph.invoke({"messages": [HumanMessage(content="hikes near Boulder")]})
    reply = state["messages"][-1].content
    assert reply.startswith("```hike-plan\n")
    assert "Hike Bear Lake Trail." in reply
    payload_text = reply.split("```hike-plan\n", 1)[1].split("\n```", 1)[0]
    payload = json.loads(payload_text)
    assert payload["location"]["name"] == "Boulder"
    assert payload["weather"]["risk"] == "low"
    assert payload["weather"]["temperatureC"] == 12
    assert payload["parks"][0]["imageUrl"] == "https://www.nps.gov/romo/photo.jpg"
    assert payload["parks"][0]["trails"][0]["duration"] == "1 hour"
    assert payload["parks"][0]["trails"][0]["difficulty"] is None


def test_chat_graph_skips_hike_plan_block_for_clarification_replies():
    def plan(query, **_kwargs):
        return {
            "query": query,
            "place": {"label": query, "name": None, "source": "needs-location"},
            "recommendation": "Tell me a city or park.",
        }

    graph = build_chat_graph(plan)
    state = graph.invoke({"messages": [HumanMessage(content="hikes near me")]})
    assert state["messages"][-1].content == "Tell me a city or park."
    assert "```hike-plan" not in state["messages"][-1].content
