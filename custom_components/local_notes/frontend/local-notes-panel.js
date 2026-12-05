// Notes page for the Local Notes integration.
// Plain web component, no build step. User text only ever goes through
// textContent / value, never innerHTML.

const ICONS = {
  menu: "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z",
  plus: "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  pencil:
    "M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z",
  delete:
    "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z",
};

const STORAGE_KEY = "local_notes.selected_list";

const STYLE = `
  :host {
    display: block;
    min-height: 100%;
    background: var(--primary-background-color);
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
    font-size: 14px;
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  button, input, select, textarea { font: inherit; color: inherit; }
  .toolbar {
    display: flex; align-items: center; gap: 8px;
    height: 56px; padding: 0 12px 0 16px;
    background: var(--app-header-background-color);
    color: var(--app-header-text-color, var(--primary-text-color));
    border-bottom: var(--app-header-border-bottom, none);
  }
  .toolbar .title { flex: 1; font-size: 20px; white-space: nowrap; }
  .toolbar input {
    width: min(320px, 50vw); padding: 8px 14px; border-radius: 18px; border: none;
    background: rgba(127, 127, 127, 0.18); color: inherit;
  }
  .toolbar input::placeholder { color: inherit; opacity: 0.7; }
  .icon-btn {
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    width: 36px; height: 36px; padding: 0; border: none; border-radius: 50%;
    background: none; cursor: pointer; color: var(--secondary-text-color);
  }
  .toolbar .icon-btn { color: inherit; }
  .icon-btn:hover { background: rgba(127, 127, 127, 0.15); }
  .icon-btn svg { width: 20px; height: 20px; fill: currentColor; }
  .layout { display: flex; gap: 16px; padding: 16px; max-width: 1100px; margin: 0 auto; }
  nav { width: 220px; flex-shrink: 0; }
  nav button.list {
    display: flex; justify-content: space-between; gap: 8px; width: 100%;
    padding: 10px 12px; margin-bottom: 2px; border: none; border-radius: 8px;
    background: none; text-align: left; cursor: pointer;
  }
  nav button.list:hover { background: rgba(127, 127, 127, 0.12); }
  nav button.list.selected {
    background: var(--primary-color); color: var(--text-primary-color, #fff);
  }
  nav button.list .count { opacity: 0.7; }
  nav button.list .name { overflow-wrap: anywhere; }
  .text-btn {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 8px 12px; border: none; border-radius: 8px; background: none;
    color: var(--primary-color); cursor: pointer; font-weight: 500;
  }
  .text-btn svg { width: 18px; height: 18px; fill: currentColor; }
  .text-btn:hover { background: rgba(127, 127, 127, 0.12); }
  .primary-btn {
    padding: 8px 16px; border: none; border-radius: 8px; cursor: pointer;
    background: var(--primary-color); color: var(--text-primary-color, #fff); font-weight: 500;
  }
  .primary-btn:disabled { opacity: 0.5; cursor: default; }
  main { flex: 1; min-width: 0; }
  .picker { display: flex; gap: 8px; align-items: center; margin-bottom: 12px; }
  .picker select { flex: 1; min-width: 0; }
  .list-head { display: flex; align-items: center; gap: 4px; margin-bottom: 12px; }
  .list-head h2 { flex: 1; margin: 0; font-size: 22px; font-weight: 400; overflow-wrap: anywhere; }
  .card {
    background: var(--card-background-color);
    border: 1px solid var(--divider-color);
    border-radius: 12px; padding: 12px;
  }
  .add { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .row .spacer { flex: 1; }
  input[type="date"], select, textarea {
    padding: 8px 10px; border-radius: 8px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color); color: var(--primary-text-color);
  }
  textarea { width: 100%; resize: vertical; min-height: 64px; line-height: 1.4; }
  .notes { display: flex; flex-direction: column; gap: 8px; }
  .note { display: flex; gap: 8px; align-items: flex-start; }
  .note .body { flex: 1; min-width: 0; }
  .note .meta { color: var(--secondary-text-color); font-size: 12px; margin-bottom: 4px; }
  .note .meta .list-name {
    margin-left: 8px; padding: 1px 8px; border-radius: 10px;
    background: rgba(127, 127, 127, 0.15);
  }
  .note .text { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.4; }
  .note.result { cursor: pointer; }
  .note.result:hover { border-color: var(--primary-color); }
  .note .actions { display: flex; flex-shrink: 0; }
  .note .editor { display: flex; flex-direction: column; gap: 8px; }
  .empty { color: var(--secondary-text-color); padding: 24px 8px; text-align: center; }
  .hint { color: var(--secondary-text-color); font-size: 12px; }
  .layout.narrow { flex-direction: column; padding: 12px; }
  .layout.narrow nav { display: none; }
  .layout.narrow .hint.keys { display: none; }
  .error {
    margin-bottom: 12px; padding: 10px 12px; border-radius: 8px;
    background: var(--error-color, #db4437); color: #fff;
  }
  dialog {
    width: min(400px, calc(100vw - 32px)); padding: 20px; border: none; border-radius: 16px;
    background: var(--card-background-color); color: var(--primary-text-color);
  }
  dialog::backdrop { background: rgba(0, 0, 0, 0.5); }
  dialog h3 { margin: 0 0 12px; font-size: 18px; font-weight: 500; }
  dialog p { margin: 0 0 12px; overflow-wrap: anywhere; }
  dialog input {
    width: 100%; margin-bottom: 16px; padding: 8px 10px; border-radius: 8px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color); color: var(--primary-text-color);
  }
  dialog .row { justify-content: flex-end; }
  .primary-btn.danger { background: var(--error-color, #db4437); color: #fff; }
`;

function svg(name) {
  return `<svg viewBox="0 0 24 24"><path d="${ICONS[name]}"></path></svg>`;
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node[key] = value;
  }
  for (const child of children) {
    if (child != null) node.append(child);
  }
  return node;
}

function iconButton(icon, title, onclick) {
  const btn = el("button", { class: "icon-btn", title, onclick });
  btn.setAttribute("aria-label", title);
  btn.innerHTML = svg(icon); // constant markup, no user text
  return btn;
}

function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function newestFirst(a, b) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.created < b.created ? 1 : a.created > b.created ? -1 : 0;
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

class LocalNotesPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = { lists: [], notes: [] };
    this._selected = null;
    this._editing = null; // id of the note being edited
    this._editorNode = null; // kept across renders so typed text survives a refresh
    this._narrow = false;
    this._dateTouched = false; // user picked a date for the next note
    this._built = false;
    this._onVisible = () => {
      if (document.visibilityState === "visible" && this._hass) this._load();
    };
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    // Native date pickers and scrollbars follow color-scheme, not HA's theme variables.
    this.style.colorScheme = hass.themes && hass.themes.darkMode ? "dark" : "light";
    if (first) {
      this._build();
      this._load();
    }
  }

  get hass() {
    return this._hass;
  }

  set narrow(value) {
    this._narrow = !!value;
    if (this._built) this._render();
  }

  set panel(_value) {}

  set route(_value) {}

  connectedCallback() {
    document.addEventListener("visibilitychange", this._onVisible);
  }

  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this._onVisible);
  }

  // ---- data -------------------------------------------------------------

  async _load() {
    try {
      this._data = await this._hass.callWS({ type: "local_notes/get" });
    } catch (err) {
      this._showError(err);
      return;
    }
    const ids = this._data.lists.map((l) => l.id);
    if (!ids.includes(this._selected)) {
      let saved = null;
      try {
        saved = localStorage.getItem(STORAGE_KEY);
      } catch (_err) {
        /* storage blocked: fall back to the first list */
      }
      this._selected = ids.includes(saved) ? saved : ids[0] ?? null;
    }
    if (!this._data.notes.some((n) => n.id === this._editing)) this._stopEditing();
    // Keep today's date current, but never undo a date the user picked.
    if (!this._addText.value && !this._dateTouched) this._addDate.value = today();
    this._render();
  }

  async _call(msg) {
    this._error.hidden = true;
    try {
      return await this._hass.callWS(msg);
    } catch (err) {
      this._showError(err);
      return undefined;
    }
  }

  _showError(err) {
    this._error.textContent = err && err.message ? err.message : String(err);
    this._error.hidden = false;
  }

  // In-page replacement for prompt()/confirm(), which phone app web views may block.
  // Resolves to the typed text (when value is given), true (confirmed) or null (cancelled).
  _ask({ title, message = "", value = null, okText = "OK", danger = false }) {
    return new Promise((resolve) => {
      if (this._dialogDone) this._dialogDone(null);
      this._dialogTitle.textContent = title;
      this._dialogMessage.textContent = message;
      this._dialogMessage.hidden = !message;
      this._dialogInput.hidden = value === null;
      this._dialogInput.value = value ?? "";
      this._dialogOk.textContent = okText;
      this._dialogOk.classList.toggle("danger", danger);
      this._dialogDone = (result) => {
        this._dialogDone = null;
        if (this._dialog.open) this._dialog.close();
        resolve(result);
      };
      this._dialogAnswer = () => (value === null ? true : this._dialogInput.value);
      this._dialog.showModal();
      if (value !== null) {
        this._dialogInput.focus();
        this._dialogInput.select();
      } else {
        this._dialogOk.focus();
      }
    });
  }

  _select(listId) {
    this._selected = listId;
    this._stopEditing();
    try {
      localStorage.setItem(STORAGE_KEY, listId);
    } catch (_err) {
      /* ignore */
    }
    this._render();
  }

  _stopEditing() {
    this._editing = null;
    this._editorNode = null;
  }

  _list(listId) {
    return this._data.lists.find((l) => l.id === listId);
  }

  _notesOf(listId) {
    return this._data.notes.filter((n) => n.list_id === listId).sort(newestFirst);
  }

  // ---- actions ----------------------------------------------------------

  async _newList() {
    const name = await this._ask({ title: "New list", value: "", okText: "Create" });
    if (name == null) return;
    const created = await this._call({ type: "local_notes/list/create", name });
    if (!created) return;
    await this._load();
    this._select(created.id);
  }

  async _renameList() {
    const list = this._list(this._selected);
    if (!list) return;
    const name = await this._ask({ title: "Rename list", value: list.name, okText: "Rename" });
    if (name == null || name === list.name) return;
    if (!(await this._call({ type: "local_notes/list/rename", list_id: list.id, name }))) return;
    await this._load();
  }

  async _deleteList() {
    const list = this._list(this._selected);
    if (!list) return;
    const count = this._notesOf(list.id).length;
    const question = count
      ? `Delete list "${list.name}" and its ${plural(count, "note")}?`
      : `Delete list "${list.name}"?`;
    if (!(await this._ask({ title: "Delete list", message: question, okText: "Delete", danger: true }))) {
      return;
    }
    const done = await this._call({ type: "local_notes/list/delete", list_id: list.id });
    if (done === undefined) return;
    this._selected = null;
    await this._load();
  }

  async _addNote() {
    const text = this._addText.value;
    if (!text.trim() || !this._selected) return;
    this._addButton.disabled = true;
    const created = await this._call({
      type: "local_notes/note/create",
      list_id: this._selected,
      text,
      date: this._addDate.value,
    });
    this._syncAddButton();
    if (!created) return;
    this._addText.value = "";
    this._addDate.value = today();
    this._dateTouched = false;
    this._syncAddButton();
    await this._load();
    this._addText.focus();
  }

  async _saveNote(note, text, date) {
    const saved = await this._call({ type: "local_notes/note/update", note_id: note.id, text, date });
    if (!saved) return;
    this._stopEditing();
    await this._load();
  }

  async _deleteNote(note) {
    const question = { title: "Delete note", message: "Delete this note?", okText: "Delete", danger: true };
    if (!(await this._ask(question))) return;
    const done = await this._call({ type: "local_notes/note/delete", note_id: note.id });
    if (done === undefined) return;
    await this._load();
  }

  // ---- rendering --------------------------------------------------------

  _build() {
    const root = this.shadowRoot;
    root.append(el("style", { textContent: STYLE }));

    this._menuButton = iconButton("menu", "Sidebar", () =>
      this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }))
    );
    this._search = el("input", {
      type: "search",
      placeholder: "Search all notes",
      oninput: () => {
        this._stopEditing();
        this._render();
      },
    });
    root.append(
      el(
        "div",
        { class: "toolbar" },
        this._menuButton,
        el("div", { class: "title", textContent: "Notes" }),
        this._search
      )
    );

    this._nav = el("nav");
    this._pickerSelect = el("select", { onchange: () => this._select(this._pickerSelect.value) });
    this._picker = el("div", { class: "picker" }, this._pickerSelect, this._newListButton());
    this._title = el("h2");
    this._head = el(
      "div",
      { class: "list-head" },
      this._title,
      iconButton("pencil", "Rename list", () => this._renameList()),
      iconButton("delete", "Delete list", () => this._deleteList())
    );

    this._addDate = el("input", {
      type: "date",
      value: today(),
      required: true,
      oninput: () => (this._dateTouched = true),
      onchange: () => (this._dateTouched = true),
    });
    this._addText = el("textarea", {
      placeholder: "Write a note…",
      rows: 2,
      oninput: () => this._syncAddButton(),
      onkeydown: (ev) => {
        if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) {
          ev.preventDefault();
          this._addNote();
        }
      },
    });
    this._addButton = el("button", {
      class: "primary-btn",
      textContent: "Add",
      disabled: true,
      onclick: () => this._addNote(),
    });
    this._add = el(
      "div",
      { class: "card add" },
      this._addText,
      el(
        "div",
        { class: "row" },
        this._addDate,
        el("span", { class: "hint keys", textContent: "Ctrl+Enter to add" }),
        el("span", { class: "spacer" }),
        this._addButton
      )
    );
    this._notes = el("div", { class: "notes" });
    this._error = el("div", { class: "error", hidden: true, role: "alert" });
    this._main = el("main", {}, this._error, this._picker, this._head, this._add, this._notes);
    this._layout = el("div", { class: "layout" }, this._nav, this._main);
    root.append(this._layout);

    this._dialogTitle = el("h3");
    this._dialogMessage = el("p");
    this._dialogInput = el("input", {
      type: "text",
      onkeydown: (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          this._dialogOk.click();
        }
      },
    });
    this._dialogOk = el("button", {
      class: "primary-btn",
      onclick: () => this._dialogDone && this._dialogDone(this._dialogAnswer()),
    });
    this._dialog = el(
      "dialog",
      {
        oncancel: (ev) => {
          ev.preventDefault();
          if (this._dialogDone) this._dialogDone(null);
        },
      },
      this._dialogTitle,
      this._dialogMessage,
      this._dialogInput,
      el(
        "div",
        { class: "row" },
        el("button", {
          class: "text-btn",
          textContent: "Cancel",
          onclick: () => this._dialogDone && this._dialogDone(null),
        }),
        this._dialogOk
      )
    );
    root.append(this._dialog);
    this._built = true;
  }

  _newListButton() {
    const btn = el("button", { class: "text-btn", onclick: () => this._newList() });
    btn.innerHTML = svg("plus"); // constant markup
    btn.append("New list");
    return btn;
  }

  _syncAddButton() {
    this._addButton.disabled = !this._addText.value.trim();
  }

  _render() {
    const narrow = this._narrow;
    const query = this._search.value.trim().toLocaleLowerCase();
    const lists = this._data.lists;
    const list = this._list(this._selected);

    this._menuButton.hidden = !narrow;
    this._layout.classList.toggle("narrow", narrow);

    // Wide: list column. Narrow: dropdown.
    this._nav.replaceChildren(
      ...lists.map((l) =>
        el(
          "button",
          {
            class: l.id === this._selected && !query ? "list selected" : "list",
            onclick: () => {
              this._search.value = "";
              this._select(l.id);
            },
          },
          el("span", { class: "name", textContent: l.name }),
          el("span", { class: "count", textContent: String(this._notesOf(l.id).length) })
        )
      ),
      this._newListButton()
    );
    this._pickerSelect.replaceChildren(
      ...lists.map((l) => el("option", { value: l.id, textContent: l.name }))
    );
    if (list) this._pickerSelect.value = list.id;
    this._picker.hidden = !narrow || !!query || !lists.length;

    if (query) {
      this._renderSearch(query);
      return;
    }

    this._head.hidden = !list;
    this._add.hidden = !list;
    if (!lists.length) {
      this._notes.replaceChildren(
        el("div", { class: "empty" }, "No lists yet. ", this._newListButton())
      );
      return;
    }
    if (!list) {
      this._notes.replaceChildren();
      return;
    }
    this._title.textContent = list.name;
    const notes = this._notesOf(list.id);
    this._notes.replaceChildren(
      ...(notes.length
        ? notes.map((n) => (n.id === this._editing ? this._editor(n) : this._noteCard(n)))
        : [el("div", { class: "empty", textContent: "No notes in this list yet." })])
    );
  }

  _renderSearch(query) {
    this._head.hidden = true;
    this._add.hidden = true;
    const names = Object.fromEntries(this._data.lists.map((l) => [l.id, l.name]));
    const matches = this._data.notes
      .filter((n) => n.text.toLocaleLowerCase().includes(query))
      .sort(newestFirst);
    this._notes.replaceChildren(
      el("div", { class: "hint", textContent: `${plural(matches.length, "note")} found` }),
      ...(matches.length
        ? matches.map((n) => {
            const card = this._noteCard(n, names[n.list_id]);
            card.classList.add("result");
            card.title = "Open this list";
            card.addEventListener("click", () => {
              this._search.value = "";
              this._select(n.list_id);
            });
            return card;
          })
        : [el("div", { class: "empty", textContent: "No notes match your search." })])
    );
  }

  _noteCard(note, listName) {
    const meta = el("div", { class: "meta", textContent: note.date });
    if (listName != null) meta.append(el("span", { class: "list-name", textContent: listName }));
    const body = el(
      "div",
      { class: "body" },
      meta,
      el("div", { class: "text", textContent: note.text })
    );
    const card = el("div", { class: "card note" }, body);
    if (listName == null) {
      card.append(
        el(
          "div",
          { class: "actions" },
          iconButton("pencil", "Edit note", () => {
            this._editing = note.id;
            this._editorNode = null;
            this._render();
          }),
          iconButton("delete", "Delete note", () => this._deleteNote(note))
        )
      );
    }
    return card;
  }

  _editor(note) {
    if (this._editorNode) return this._editorNode;
    const text = el("textarea", { value: note.text });
    text.rows = Math.min(Math.max(note.text.split("\n").length + 1, 3), 15);
    const date = el("input", { type: "date", value: note.date, required: true });
    const save = el("button", {
      class: "primary-btn",
      textContent: "Save",
      onclick: () => this._saveNote(note, text.value, date.value),
    });
    const cancel = el("button", {
      class: "text-btn",
      textContent: "Cancel",
      onclick: () => {
        this._stopEditing();
        this._render();
      },
    });
    text.addEventListener("input", () => (save.disabled = !text.value.trim()));
    text.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) {
        ev.preventDefault();
        if (text.value.trim()) save.click();
      } else if (ev.key === "Escape") {
        cancel.click();
      }
    });
    queueMicrotask(() => text.focus());
    this._editorNode = el(
      "div",
      { class: "card note" },
      el(
        "div",
        { class: "body editor" },
        text,
        el("div", { class: "row" }, date, el("span", { class: "spacer" }), cancel, save)
      )
    );
    return this._editorNode;
  }
}

// After an update HA can load the new script into a page that already has the old one.
if (!customElements.get("local-notes-panel")) {
  customElements.define("local-notes-panel", LocalNotesPanel);
}
