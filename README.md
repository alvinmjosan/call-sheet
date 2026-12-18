# Film Call Sheet

A tiny, mobile-first web app for creating and sharing a film shoot call sheet. Built with plain HTML, CSS, and JavaScript—no frameworks, build step, or backend.

## What It Does
- **Shoot Day:** Set date, location, and general call time.
- **Scenes & Cast:** Add, edit, and delete scenes and cast members. Both lists sort automatically by time.
- **Paste Scene List:** Paste multiple scenes at once (`scene, description, HH:MM`). Descriptions can contain commas, and pasted scenes append to your existing list.
- **Auto-Save:** Saves your working sheet automatically in `localStorage`.
- **Share Link:** Encodes the sheet into the URL hash (`#s=...`) so anyone can open it in read-only mode without signing in or overwriting their own saved sheet.
- **Print View:** Print button with `@media print` styles that hide forms and buttons.

## How to Run It
1. **Directly in a browser:** Open `index.html` by double-clicking it (note: sharing links from `file://` is blocked because another phone cannot open a local file path).
2. **With a local server (optional):** Run any static server in this folder, for example:
   ```sh
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000`.
3. **Tests:** Open `tests.html` in a browser to run the unit checks on `logic.js`.

## How to Deploy to GitHub Pages
1. Push `index.html`, `style.css`, `logic.js`, `app.js`, `tests.html`, and `README.md` to a GitHub repository.
2. Go to **Settings → Pages** in your repository.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
4. Open the published `https://<username>.github.io/<repo>/` URL to create and share call sheets.

## Known Limits
- **URL length:** Very large call sheets produce long share URLs; some messaging apps or browsers may truncate URLs that are thousands of characters long.
- **Per-browser storage:** Auto-save uses `localStorage`, so your draft stays on the specific browser and device you used.
- **No live sync:** Shared links are a snapshot at the time you clicked **Copy share link**. Edits made afterward require copying a new link.

## How I Used AI
- **In this session:** An AI assistant helped plan the file structure, write the initial `logic.js`, `index.html`, `style.css`, `app.js`, `tests.html`, and `README.md`, and run automated checks on the pure logic and browser behavior.
- **What I checked and changed myself:** _[Add your own notes here after reviewing the code and testing on your phone.]_
