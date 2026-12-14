"""Conversational graph served to the hike planner chat.

The LangGraph server streams the ``messages`` channel. This graph reads the
thread, keeps an earlier place when a follow-up does not name one, runs the
fixed hike graph, and returns the planner text as one assistant message.
``timezone`` is the hiker's IANA zone when the client sends one.
"""

from __future__ import annotations

from typing import Any

from langchain_core.messages import AIMessage
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from typing_extensions import Annotated, TypedDict

from hike_agent.cli import plan_hike
from hike_agent.extract import extract_hike_request


class ChatState(TypedDict, total=False):
    messages: Annotated[list[Any], add_messages]
    coordinates: dict[str, Any]
    timezone: str


def latest_human_text(messages: list[Any] | None) -> str:
    """Text of the newest human message, or the newest message of any role."""

    chosen = ""
    for message in reversed(messages or []):
        role, text = _role_and_text(message)
        if not text.strip():
            continue
        if role in {"human", "user"}:
            return text
        if not chosen:
            chosen = text
    return chosen


def human_texts(messages: list[Any] | None) -> list[str]:
    """Human message texts, oldest first."""

    texts: list[str] = []
    for message in messages or []:
        role, text = _role_and_text(message)
        if role in {"human", "user"} and text.strip():
            texts.append(text)
    return texts


def hike_request_from_messages(messages: list[Any] | None, *, timezone: str | None = None) -> dict:
    """Place and date for this turn.

    A follow-up that names no place keeps the place from the latest earlier
    message that had one. A new date on that follow-up replaces the old date.
    A follow-up with no date keeps the earlier date. A message that names a
    place, or an invalid date, is used on its own.
    """

    texts = human_texts(messages)
    if not texts:
        return extract_hike_request(latest_human_text(messages), timezone=timezone)
    latest = extract_hike_request(texts[-1], timezone=timezone)
    when = latest.get("when") or {}
    if latest.get("place") or when.get("invalid"):
        return latest
    for earlier in reversed(texts[:-1]):
        prior = extract_hike_request(earlier, timezone=timezone)
        if not prior.get("place"):
            continue
        return {
            "place": prior["place"],
            "when": when or prior.get("when") or {},
            "coordinates": latest.get("coordinates") or prior.get("coordinates"),
            "timezone": latest.get("timezone"),
        }
    return latest


def build_chat_graph(plan=None):
    """Compile the chat graph. Tests can pass a fake ``plan`` callable."""

    planner = plan or plan_hike

    def plan_node(state: ChatState) -> dict[str, Any]:
        timezone = state.get("timezone")
        extracted = hike_request_from_messages(state.get("messages"), timezone=timezone)
        coordinates = state.get("coordinates") or extracted.get("coordinates")
        result = planner(
            extracted.get("place") or "",
            when=extracted.get("when") or {},
            coordinates=coordinates,
            timezone=timezone or extracted.get("timezone"),
        )
        answer = (result or {}).get("recommendation") or "No recommendation was produced."
        return {"messages": [AIMessage(content=answer)]}

    graph = StateGraph(ChatState)
    graph.add_node("plan", plan_node)
    graph.add_edge(START, "plan")
    graph.add_edge("plan", END)
    return graph.compile()


def _role_and_text(message: Any) -> tuple[str, str]:
    if isinstance(message, dict):
        role = str(message.get("type") or message.get("role") or "")
        content = message.get("content", "")
    else:
        role = str(getattr(message, "type", "") or "")
        content = getattr(message, "content", "")
    return role, _content_text(content)


def _content_text(content: Any) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and block.get("type") in {None, "text"}:
                parts.append(str(block.get("text") or ""))
        return " ".join(part for part in parts if part)
    return str(content or "")


graph = build_chat_graph()
