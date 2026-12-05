"""The notes data: lists, notes, validation and saving."""

import pytest

from custom_components.local_notes.store import NotesError, NotesStore


async def test_create_and_rename_list(notes_store):
    created = await notes_store.async_create_list("House services")
    assert notes_store.data()["lists"] == [{"id": created["id"], "name": "House services"}]

    renamed = await notes_store.async_rename_list(created["id"], "  Services ")
    assert renamed == {"id": created["id"], "name": "Services"}
    assert notes_store.data()["lists"] == [renamed]


@pytest.mark.parametrize("name", ["", "   "])
async def test_blank_list_name_rejected(notes_store, name):
    with pytest.raises(NotesError) as err:
        await notes_store.async_create_list(name)
    assert err.value.code == "invalid"


async def test_duplicate_list_name_rejected_ignoring_case(notes_store):
    events = await notes_store.async_create_list("Events")
    with pytest.raises(NotesError) as err:
        await notes_store.async_create_list("events")
    assert err.value.code == "invalid"

    other = await notes_store.async_create_list("Metrics")
    with pytest.raises(NotesError):
        await notes_store.async_rename_list(other["id"], "EVENTS")

    # Changing only the case of a list's own name is fine.
    assert (await notes_store.async_rename_list(events["id"], "EVENTS"))["name"] == "EVENTS"


async def test_note_crud(notes_store):
    lst = await notes_store.async_create_list("Events")
    note = await notes_store.async_create_note(
        lst["id"], "Recuperator filter replaced,\nG4+F7", "2026-11-29"
    )
    assert note["text"] == "Recuperator filter replaced,\nG4+F7"
    assert note["date"] == "2026-11-29"
    assert note["list_id"] == lst["id"]
    assert notes_store.data()["notes"] == [note]

    moved = await notes_store.async_update_note(note["id"], date="2026-11-28")
    assert moved["date"] == "2026-11-28"
    assert moved["text"] == note["text"]
    assert moved["updated"] >= note["updated"]
    assert moved["created"] == note["created"]

    edited = await notes_store.async_update_note(note["id"], text="Filter replaced")
    assert edited["text"] == "Filter replaced"
    assert edited["date"] == "2026-11-28"

    await notes_store.async_delete_note(note["id"])
    assert notes_store.data()["notes"] == []


@pytest.mark.parametrize("text", ["", "  \n "])
async def test_blank_note_rejected(notes_store, text):
    lst = await notes_store.async_create_list("Events")
    with pytest.raises(NotesError) as err:
        await notes_store.async_create_note(lst["id"], text, "2026-11-29")
    assert err.value.code == "invalid"
    note = await notes_store.async_create_note(lst["id"], "ok", "2026-11-29")
    with pytest.raises(NotesError):
        await notes_store.async_update_note(note["id"], text=text)


@pytest.mark.parametrize("date", ["2026-13-01", "29/11/2026", "2026-11-29T10:00", "", "20261129"])
async def test_bad_date_rejected(notes_store, date):
    lst = await notes_store.async_create_list("Events")
    with pytest.raises(NotesError) as err:
        await notes_store.async_create_note(lst["id"], "Filter", date)
    assert err.value.code == "invalid"


async def test_unknown_ids_not_found(notes_store):
    for call in (
        notes_store.async_rename_list("nope", "X"),
        notes_store.async_delete_list("nope"),
        notes_store.async_create_note("nope", "text", "2026-11-29"),
        notes_store.async_update_note("nope", text="x"),
        notes_store.async_delete_note("nope"),
    ):
        with pytest.raises(NotesError) as err:
            await call
        assert err.value.code == "not_found"


async def test_delete_list_removes_its_notes(notes_store):
    first = await notes_store.async_create_list("Events")
    second = await notes_store.async_create_list("Metrics")
    await notes_store.async_create_note(first["id"], "a", "2026-11-29")
    kept = await notes_store.async_create_note(second["id"], "b", "2026-11-29")

    await notes_store.async_delete_list(first["id"])

    assert notes_store.data()["lists"] == [second]
    assert notes_store.data()["notes"] == [kept]


async def test_persists_across_reload(hass, notes_store):
    lst = await notes_store.async_create_list("Events")
    await notes_store.async_create_note(lst["id"], "Filter", "2026-11-29")

    reloaded = NotesStore(hass)
    await reloaded.async_load()

    assert reloaded.data() == notes_store.data()
