"""Adding the integration and its sidebar page."""

from homeassistant.components import frontend
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.data_entry_flow import FlowResultType

from custom_components.local_notes.const import DOMAIN, PANEL_URL


async def test_user_flow_creates_entry(hass):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Local Notes"
    await hass.async_block_till_done()

    again = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert again["type"] is FlowResultType.ABORT
    assert again["reason"] == "single_instance_allowed"


async def test_setup_registers_panel(hass, setup_integration):
    panel = hass.data[frontend.DATA_PANELS][PANEL_URL]
    assert panel.sidebar_title == "Notes"
    assert panel.sidebar_icon == "mdi:notebook-outline"
    assert panel.require_admin is False

    assert await hass.config_entries.async_unload(setup_integration.entry_id)
    await hass.async_block_till_done()
    assert PANEL_URL not in hass.data[frontend.DATA_PANELS]


async def test_reload_entry(hass, setup_integration):
    for _ in range(2):
        assert await hass.config_entries.async_reload(setup_integration.entry_id)
        await hass.async_block_till_done()
    assert setup_integration.state is ConfigEntryState.LOADED
    assert PANEL_URL in hass.data[frontend.DATA_PANELS]


async def test_panel_script_is_served(hass, setup_integration, hass_client):
    panel = hass.data[frontend.DATA_PANELS][PANEL_URL]
    url = panel.config["_panel_custom"]["module_url"]
    client = await hass_client()
    response = await client.get(url)
    assert response.status == 200
    assert "local-notes-panel" in await response.text()


async def test_panel_url_follows_script_contents(hass, setup_integration):
    """Browsers cache the script, so its URL must change whenever the file does."""
    import hashlib
    from pathlib import Path

    script = Path(__file__).parents[1] / "custom_components/local_notes/frontend/local-notes-panel.js"
    digest = hashlib.sha256(script.read_bytes()).hexdigest()[:12]
    panel = hass.data[frontend.DATA_PANELS][PANEL_URL]
    assert panel.config["_panel_custom"]["module_url"].endswith(f"local-notes-panel.js?v={digest}")
