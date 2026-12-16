const PDF_FOLDER_ID = "1Gvgd8o1F4o3ZcyCKASMOPPYHRnNEo4l5";
const PDF_CHUNK_BYTES = 8 * 1024 * 1024;

function doGet(event) {
  const callback = String(event.parameter.callback || "");
  if (!/^[A-Za-z_$][A-Za-z0-9_$]{0,80}$/.test(callback)) {
    return ContentService.createTextOutput("A valid callback parameter is required.")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  try {
    const action = String(event.parameter.action || "");
    if (action === "list") {
      return jsonp(callback, { documents: listPdfs() });
    }
    if (action === "file") {
      return jsonp(callback, getPdfChunk(
        event.parameter.id,
        event.parameter.offset,
        event.parameter.length,
      ));
    }
    return jsonp(callback, { error: "Unknown action." });
  } catch (error) {
    console.error("Reader library request failed:", error);
    return jsonp(callback, { error: "Could not read the public PDF library." });
  }
}

function listPdfs() {
  const folder = DriveApp.getFolderById(PDF_FOLDER_ID);
  const files = folder.getFiles();
  const documents = [];
  while (files.hasNext()) {
    const file = files.next();
    if (file.getMimeType() === MimeType.PDF) {
      documents.push({ id: file.getId(), name: file.getName(), size: file.getSize() });
    }
  }
  documents.sort((a, b) => a.name.localeCompare(b.name));
  return documents;
}

function getPdfChunk(id, offset, length) {
  if (!/^[A-Za-z0-9_-]+$/.test(String(id || ""))) {
    throw new Error("Invalid PDF ID.");
  }
  const start = Number(offset);
  const chunkLength = Number(length);
  if (!Number.isSafeInteger(start) || start < 0
      || !Number.isSafeInteger(chunkLength) || chunkLength < 1
      || chunkLength > PDF_CHUNK_BYTES) {
    throw new Error("Invalid PDF chunk range.");
  }

  const file = DriveApp.getFileById(id);
  if (file.getMimeType() !== MimeType.PDF || !isInLibraryFolder(file)) {
    throw new Error("PDF not found in the configured library.");
  }
  const bytes = file.getBlob().getBytes();
  if (start >= bytes.length) {
    throw new Error("PDF chunk starts beyond the end of the file.");
  }
  const end = Math.min(start + chunkLength, bytes.length);
  return {
    offset: start,
    totalSize: bytes.length,
    base64: Utilities.base64Encode(bytes.slice(start, end)),
  };
}

function isInLibraryFolder(file) {
  const parents = file.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === PDF_FOLDER_ID) return true;
  }
  return false;
}

function jsonp(callback, data) {
  return ContentService.createTextOutput(
    callback + "(" + JSON.stringify(data) + ");",
  ).setMimeType(ContentService.MimeType.JAVASCRIPT);
}
