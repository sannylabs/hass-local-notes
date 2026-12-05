"""Websocket commands used by the Notes page."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from functools import wraps
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN
from .store import NotesError, NotesStore

type Handler = Callable[[NotesStore, dict[str, Any]], Awaitable[Any]]


def _command(schema: dict) -> Callable[[Handler], websocket_api.WebSocketCommandHandler]:
    """Wrap a store call: find the loaded store, run it, send its result or error."""

    def decorator(func: Handler) -> websocket_api.WebSocketCommandHandler:
        @websocket_api.websocket_command(schema)
        @websocket_api.async_response
        @wraps(func)
        async def handler(
            hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
        ) -> None:
            entries = hass.config_entries.async_loaded_entries(DOMAIN)
            if not entries:
                connection.send_error(msg["id"], "not_loaded", "Local Notes is not loaded")
                return
            try:
                result = await func(entries[0].runtime_data, msg)
            except NotesError as err:
                connection.send_error(msg["id"], err.code, str(err))
                return
            connection.send_result(msg["id"], result)

        return handler

    return decorator


@_command({vol.Required("type"): "local_notes/get"})
async def ws_get(store: NotesStore, msg: dict[str, Any]) -> dict:
    return store.data()


@_command({vol.Required("type"): "local_notes/list/create", vol.Required("name"): str})
async def ws_list_create(store: NotesStore, msg: dict[str, Any]) -> dict:
    return await store.async_create_list(msg["name"])


@_command(
    {
        vol.Required("type"): "local_notes/list/rename",
        vol.Required("list_id"): str,
        vol.Required("name"): str,
    }
)
async def ws_list_rename(store: NotesStore, msg: dict[str, Any]) -> dict:
    return await store.async_rename_list(msg["list_id"], msg["name"])


@_command({vol.Required("type"): "local_notes/list/delete", vol.Required("list_id"): str})
async def ws_list_delete(store: NotesStore, msg: dict[str, Any]) -> None:
    await store.async_delete_list(msg["list_id"])


@_command(
    {
        vol.Required("type"): "local_notes/note/create",
        vol.Required("list_id"): str,
        vol.Required("text"): str,
        vol.Required("date"): str,
    }
)
async def ws_note_create(store: NotesStore, msg: dict[str, Any]) -> dict:
    return await store.async_create_note(msg["list_id"], msg["text"], msg["date"])


@_command(
    {
        vol.Required("type"): "local_notes/note/update",
        vol.Required("note_id"): str,
        vol.Optional("text"): str,
        vol.Optional("date"): str,
    }
)
async def ws_note_update(store: NotesStore, msg: dict[str, Any]) -> dict:
    return await store.async_update_note(msg["note_id"], text=msg.get("text"), date=msg.get("date"))


@_command({vol.Required("type"): "local_notes/note/delete", vol.Required("note_id"): str})
async def ws_note_delete(store: NotesStore, msg: dict[str, Any]) -> None:
    await store.async_delete_note(msg["note_id"])


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    for handler in (
        ws_get,
        ws_list_create,
        ws_list_rename,
        ws_list_delete,
        ws_note_create,
        ws_note_update,
        ws_note_delete,
    ):
        websocket_api.async_register_command(hass, handler)
