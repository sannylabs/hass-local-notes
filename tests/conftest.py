"""Shared fixtures for the Local Notes tests."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from custom_components.local_notes.store import NotesStore  # noqa: E402

pytest_plugins = "pytest_homeassistant_custom_component"


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    yield


@pytest.fixture
async def notes_store(hass):
    store = NotesStore(hass)
    await store.async_load()
    return store


@pytest.fixture
async def setup_integration(hass):
    """Set up Local Notes; returns the config entry."""
    from pytest_homeassistant_custom_component.common import MockConfigEntry

    from custom_components.local_notes.const import DOMAIN

    entry = MockConfigEntry(domain=DOMAIN, title="Local Notes")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry
