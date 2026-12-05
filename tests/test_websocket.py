"""The commands the Notes page uses."""

async def _call(client, **msg):
    await client.send_json_auto_id(msg)
    return await client.receive_json()


async def test_round_trip(hass, setup_integration, hass_ws_client):
    client = await hass_ws_client(hass)

    lst = (await _call(client, type="local_notes/list/create", name="Events"))["result"]
    note = (
        await _call(
            client,
            type="local_notes/note/create",
            list_id=lst["id"],
            text="Filter replaced",
            date="2026-11-29",
        )
    )["result"]
    got = (await _call(client, type="local_notes/get"))["result"]
    assert got == {"lists": [lst], "notes": [note]}

    edited = await _call(client, type="local_notes/note/update", note_id=note["id"], text="Filters")
    assert edited["result"]["text"] == "Filters"
    renamed = await _call(client, type="local_notes/list/rename", list_id=lst["id"], name="Service")
    assert renamed["result"]["name"] == "Service"

    assert (await _call(client, type="local_notes/note/delete", note_id=note["id"]))["success"]
    assert (await _call(client, type="local_notes/list/delete", list_id=lst["id"]))["success"]
    assert (await _call(client, type="local_notes/get"))["result"] == {"lists": [], "notes": []}


async def test_errors(hass, setup_integration, hass_ws_client):
    client = await hass_ws_client(hass)

    blank = await _call(client, type="local_notes/list/create", name="  ")
    assert blank["success"] is False
    assert blank["error"]["code"] == "invalid"
    assert blank["error"]["message"] == "List name can't be empty"

    missing = await _call(client, type="local_notes/note/delete", note_id="nope")
    assert missing["success"] is False
    assert missing["error"]["code"] == "not_found"


async def test_non_admin_can_use(hass, setup_integration, hass_ws_client, hass_read_only_access_token):
    client = await hass_ws_client(hass, hass_read_only_access_token)
    created = await _call(client, type="local_notes/list/create", name="Events")
    assert created["success"]
    assert (await _call(client, type="local_notes/get"))["result"]["lists"] == [created["result"]]


async def test_not_loaded(hass, setup_integration, hass_ws_client):
    assert await hass.config_entries.async_unload(setup_integration.entry_id)
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)
    reply = await _call(client, type="local_notes/get")
    assert reply["success"] is False
    assert reply["error"]["code"] == "not_loaded"
