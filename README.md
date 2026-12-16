# Research Library for APA 7

A client-side, GitHub Pages compatible research reference manager focused on APA 7th edition citations, local PDF reading, highlights, notes, tags, and persistent IndexedDB-backed storage.

## Features
- Create and organize academic references by type
- Generate APA 7 reference list and in-text citations
- Store all data in IndexedDB so it survives reloads and browser restarts
- Upload and view PDFs in-browser with page navigation and zoom
- Add persistent highlights and notes to selected PDF text
- Track reading progress and reading status
- Search, filter, and tag references
- Export and import the full library as a ZIP backup
- Works as a static site for GitHub Pages

## Tech stack
- React
- TypeScript
- Vite
- Dexie / IndexedDB
- PDF.js
- JSZip

## Local development

1. Install dependencies
   ```bash
   npm install
   ```
2. Run the app locally
   ```bash
   npm run dev -- --host 0.0.0.0
   ```
3. Open the local Vite URL in the browser.

## Production build

```bash
npm run build
```

The compiled production files are available in the `dist/` folder.

## Deploy to GitHub Pages

This project is configured for static deployment on GitHub Pages.

Recommended setup:
- Use the included GitHub Actions workflow in `.github/workflows/deploy-pages.yml`
- Push to the `main` branch
- Enable GitHub Pages in repository settings with the `GitHub Actions` source

If you are deploying to a custom repository or sub-path, update the `base` value in `vite.config.ts` and the `homepage` field in `package.json` accordingly.

## Storage model

The app stores data in IndexedDB rather than localStorage.

Tables include:
- `references`
- `pdfs`
- `highlights`
- `notes`
- `bookmarks`
- `tags`
- `settings`

This ensures the library persists locally without a backend.

## Import / export

Use the Settings screen to:
- Export the library as a ZIP backup
- Import a previously exported backup

The export includes the current database contents and any associated PDF blobs. The ZIP contains a `library.json` file and a `pdfs/` folder for stored documents.

## Limitations

- External metadata lookup is not required and is intentionally optional.
- Browser storage has capacity limits; large PDF collections may eventually require file management discipline.
- Because this is a static app, network-dependent features require internet access.

## Public Google Drive PDF library

The reader can list PDFs from one Google Drive folder through a read-only Google
Apps Script web app. The script runs as its owner, so anyone who can reach the
endpoint can list and read the PDFs in that folder. Only put files there that
you intend to publish. The reader uses JSONP because Apps Script web apps do not
provide a configurable CORS response for normal browser `fetch` requests.

1. Create a Drive folder for the reader and upload PDFs directly into it. You do
   not need to change the folder's Drive sharing settings.
2. Open [script.new](https://script.new) while signed into the Google account
   that owns the folder. Replace the contents of `Code.gs` with
   `google-apps-script/reader-library/Code.gs`.
3. The prepared `Code.gs` already contains your folder ID. If you use another
   folder, replace `PDF_FOLDER_ID` with the ID from its URL:
   `https://drive.google.com/drive/folders/FOLDER_ID`.
4. Save, select **Deploy → New deployment**, choose **Web app**, set **Execute
   as** to **Me**, and set access to **Anyone**. Authorize the requested Drive
   access as the folder owner, then deploy. If Google Workspace blocks public
   web apps, this no-sign-in setup cannot be used with that account.
5. Copy the deployed web app URL ending in `/exec`. Set it as
   `window.READER_STORAGE_API` in `reader/index.html`.
6. Commit and push the reader changes to GitHub Pages. Test the public reader;
   the **Shared library** group should list the folder's PDFs.

To add or remove a PDF later, change the contents of the Drive folder. If you
edit the Apps Script code, deploy a new version. The endpoint has no upload or
delete actions. PDFs are transferred through Apps Script in 8 MiB Base64 chunks
to avoid oversized responses; very large files can still take time or hit
Google's execution limits.

Although the Drive folder can remain private, the public web app reads it as
its owner. Anyone with the reader endpoint can therefore list and download its
PDFs. Only place files there that you intend to make public.

The reader's **Clear data** button deletes its local IndexedDB PDFs and its
saved reader settings, Gemini key, highlights, and page progress in the current
browser. It does not delete Drive files or data belonging to other parts of the
site.

## Testing

```bash
npm test
```

This includes the APA citation engine checks and a few library persistence assertions.
