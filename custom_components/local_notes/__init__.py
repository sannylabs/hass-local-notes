"""Local Notes: lists of dated plain-text notes on their own sidebar page."""

from __future__ import annotations

import hashlib
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN, PANEL_ELEMENT, PANEL_URL, STATIC_URL
from .store import NotesStore
from .websocket import async_register_commands

type NotesConfigEntry = ConfigEntry[NotesStore]

FRONTEND_DIR = Path(__file__).parent / "frontend"
SCRIPT = f"{PANEL_ELEMENT}.js"


def _script_digest() -> str:
    return hashlib.sha256((FRONTEND_DIR / SCRIPT).read_bytes()).hexdigest()[:12]


async def async_setup_entry(hass: HomeAssistant, entry: NotesConfigEntry) -> bool:
    store = NotesStore(hass)
    await store.async_load()
    entry.runtime_data = store

    # Static paths and websocket commands can't be unregistered: add them once per HA run.
    if not hass.data.get(DOMAIN):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL, str(FRONTEND_DIR), False)]
        )
        async_register_commands(hass)
        hass.data[DOMAIN] = True

    # Browsers cache the script: tie its URL to the file contents so updates reach them.
    digest = await hass.async_add_executor_job(_script_digest)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name=PANEL_ELEMENT,
        sidebar_title="Notes",
        sidebar_icon="mdi:notebook-outline",
        module_url=f"{STATIC_URL}/{SCRIPT}?v={digest}",
        require_admin=False,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: NotesConfigEntry) -> bool:
    frontend.async_remove_panel(hass, PANEL_URL)
    return True
