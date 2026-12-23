"""The chat graph turns one human message into the planner's reply."""

import json

from langchain_core.messages import HumanMessage

from hike_agent.chat_graph import build_chat_graph, latest_human_text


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
