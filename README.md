# Vampire: The Dark Ages — Character Sheet

A single-page web app for creating and maintaining a **Vampire: The Dark Ages** character sheet.

It’s designed to feel like a digital sheet you can keep on disk: you open a JSON sheet file, edit it, and save your changes back to that same file.

## What this app does

- Lets you fill in and edit a full character sheet (text fields and ratings).
- Loads and saves character sheets as **.json** files.
- When your browser supports it, edits are **auto-saved** back to the file you opened.

## How to use it (requirements + starting the app)

### Requirements

- **Node.js** (includes npm). If you don’t have it installed, install the current LTS version.
- A modern browser (Chrome/Edge work best for direct file saving).

### Start the app

In a terminal from the project folder:

```bash
npm install
npm start
```

Then open the URL shown in the terminal (usually `http://localhost:5173`).

## Using the app

### Editing

- Click into any field and type to edit.
- Use the dot/square controls to set ratings.

### Character sheet file management

This app treats your character sheet as a JSON file.

#### Open

1. Use **Open**.
2. Choose an existing `.json` character sheet file.
3. The sheet loads into the app and becomes your “current file”.
4. The url is updated to identify the current file, so you can bookmark the url.

If you want an example sheet to start from, this repo includes `reference-sheet.v1.json`.

#### Save (auto-save)

If your browser supports the **File System Access API** (commonly Chrome and Edge):

- After you open a file, changes are **automatically saved** back to that same file shortly after you edit (debounced).
- The app also tracks a save status (e.g. saved/saving/error) so you can see what’s happening.

#### Save As

- **Save As** lets you write the current sheet to a new file.
- If your browser supports a save picker, you’ll be prompted for a location and filename.
- If not supported, the app will **download** the sheet as a `.json` file instead.

#### Browser support notes

- Some browsers (notably Firefox) don’t support direct “save back to the same file”. In those cases, **Save As** uses the download fallback.
- Regardless of browser support, the saved result is a human-readable JSON file.

## Troubleshooting

- If `npm install` fails, make sure Node.js is installed and restart your terminal.
- If **Open/Save** buttons behave differently than expected, try Chrome or Edge for best file support.

## Technical information

For technical information about the applications, see the AGENTS.md file.
