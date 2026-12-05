# Local Notes for Home Assistant

A Notes page in the Home Assistant sidebar for keeping lists of dated, plain-text notes:
house services done, HA changes, meter readings, events like a filter replacement.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/sannylabs/hass-local-notes/main/docs/screenshot-dark.png">
  <img alt="The Notes page: lists on the left, dated notes of the selected list on the right (sample notes)" src="https://raw.githubusercontent.com/sannylabs/hass-local-notes/main/docs/screenshot-light.png">
</picture>

- Make your own lists; rename or delete them.
- Each note is plain text (line breaks kept) with a date, today by default.
- Notes are shown newest first; search covers all lists.
- Stored in `.storage/local_notes`, so normal HA backups include them.
- Every HA user can open the page. There are no entities or actions.

## Install

HACS: add this repository as a custom repository (category Integration), install
**Local Notes**, restart Home Assistant.

Manual: copy `custom_components/local_notes` into your `config/custom_components/`
and restart Home Assistant.

Then go to **Settings → Devices & services → Add integration → Local Notes**.
A **Notes** item appears in the sidebar.

Removing the integration removes the page but keeps your notes; adding it again
brings them back.

## Development

```bash
pip install -r requirements_test.txt
pytest
```
