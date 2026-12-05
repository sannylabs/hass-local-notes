"""Lists of dated plain-text notes, kept in one HA storage file."""

from __future__ import annotations

from datetime import date as date_cls
from typing import Any
from uuid import uuid4

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import STORAGE_KEY, STORAGE_VERSION


class NotesError(Exception):
    """A request the notes data refuses; code is "not_found" or "invalid"."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def _clean_name(name: str) -> str:
    name = name.strip()
    if not name:
        raise NotesError("invalid", "List name can't be empty")
    return name


def _check_text(text: str) -> str:
    if not text.strip():
        raise NotesError("invalid", "Note can't be empty")
    return text


def _check_date(value: str) -> str:
    try:
        parsed = date_cls.fromisoformat(value)
    except ValueError:
        parsed = None
    if parsed is None or parsed.isoformat() != value:
        raise NotesError("invalid", f"Date must look like 2026-11-29, got {value!r}")
    return value


class NotesStore:
    """All lists and notes; every change is saved straight away."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._lists: list[dict[str, str]] = []
        self._notes: list[dict[str, str]] = []

    async def async_load(self) -> None:
        stored = await self._store.async_load() or {}
        self._lists = stored.get("lists", [])
        self._notes = stored.get("notes", [])

    def data(self) -> dict[str, list[dict[str, str]]]:
        return {
            "lists": [dict(item) for item in self._lists],
            "notes": [dict(item) for item in self._notes],
        }

    async def _async_save(self) -> None:
        await self._store.async_save({"lists": self._lists, "notes": self._notes})

    def _list(self, list_id: str) -> dict[str, str]:
        for item in self._lists:
            if item["id"] == list_id:
                return item
        raise NotesError("not_found", "That list no longer exists")

    def _note(self, note_id: str) -> dict[str, str]:
        for item in self._notes:
            if item["id"] == note_id:
                return item
        raise NotesError("not_found", "That note no longer exists")

    def _check_unique(self, name: str, own_id: str | None = None) -> None:
        folded = name.casefold()
        for item in self._lists:
            if item["id"] != own_id and item["name"].casefold() == folded:
                raise NotesError("invalid", f'A list called "{item["name"]}" already exists')

    async def async_create_list(self, name: str) -> dict[str, str]:
        name = _clean_name(name)
        self._check_unique(name)
        item = {"id": uuid4().hex, "name": name}
        self._lists.append(item)
        await self._async_save()
        return dict(item)

    async def async_rename_list(self, list_id: str, name: str) -> dict[str, str]:
        item = self._list(list_id)
        name = _clean_name(name)
        self._check_unique(name, own_id=list_id)
        item["name"] = name
        await self._async_save()
        return dict(item)

    async def async_delete_list(self, list_id: str) -> None:
        item = self._list(list_id)
        self._lists.remove(item)
        self._notes = [note for note in self._notes if note["list_id"] != list_id]
        await self._async_save()

    async def async_create_note(self, list_id: str, text: str, date: str) -> dict[str, str]:
        self._list(list_id)
        now = dt_util.utcnow().isoformat()
        item = {
            "id": uuid4().hex,
            "list_id": list_id,
            "text": _check_text(text),
            "date": _check_date(date),
            "created": now,
            "updated": now,
        }
        self._notes.append(item)
        await self._async_save()
        return dict(item)

    async def async_update_note(
        self, note_id: str, text: str | None = None, date: str | None = None
    ) -> dict[str, str]:
        item = self._note(note_id)
        new_text = item["text"] if text is None else _check_text(text)
        new_date = item["date"] if date is None else _check_date(date)
        item.update(text=new_text, date=new_date, updated=dt_util.utcnow().isoformat())
        await self._async_save()
        return dict(item)

    async def async_delete_note(self, note_id: str) -> None:
        self._notes.remove(self._note(note_id))
        await self._async_save()
