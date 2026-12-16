import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(resolve("google-apps-script/reader-library/Code.gs"), "utf8");

function createFile({
  id,
  name,
  mimeType,
  parentId = "1Gvgd8o1F4o3ZcyCKASMOPPYHRnNEo4l5",
  content = "",
}) {
  return {
    getBlob: () => ({ getBytes: () => Buffer.from(content) }),
    getId: () => id,
    getMimeType: () => mimeType,
    getName: () => name,
    getParents: () => {
      let available = true;
      return {
        hasNext: () => available,
        next: () => {
          available = false;
          return { getId: () => parentId };
        },
      };
    },
  };
}

function createScript(files) {
  const folder = {
    getFiles: () => {
      let index = 0;
      return {
        hasNext: () => index < files.length,
        next: () => files[index++],
      };
    },
  };
  const context = {
    ContentService: {
      MimeType: { JAVASCRIPT: "application/javascript", TEXT: "text/plain" },
      createTextOutput: text => ({
        text,
        setMimeType(mimeType) {
          this.mimeType = mimeType;
          return this;
        },
      }),
    },
    DriveApp: {
      getFolderById: vi.fn(() => folder),
      getFileById: vi.fn(id => {
        const file = files.find(item => item.getId() === id);
        if (!file) throw new Error("File not found.");
        return file;
      }),
    },
    MimeType: { PDF: "application/pdf" },
    Utilities: { base64Encode: bytes => Buffer.from(bytes).toString("base64") },
    console: { error: vi.fn() },
  };
  runInNewContext(source, context);
  return context;
}

function parseJsonp(response, callback) {
  expect(response.mimeType).toBe("application/javascript");
  expect(response.text.startsWith(`${callback}(`)).toBe(true);
  return JSON.parse(response.text.slice(callback.length + 1, -2));
}

describe("Google Apps Script reader library", () => {
  it("lists only PDFs directly in the configured folder", () => {
    const script = createScript([
      createFile({ id: "pdf-1", name: "Z paper.pdf", mimeType: "application/pdf" }),
      createFile({ id: "text-1", name: "notes.txt", mimeType: "text/plain" }),
      createFile({ id: "pdf-2", name: "A paper.pdf", mimeType: "application/pdf" }),
    ]);

    const response = script.doGet({ parameter: { action: "list", callback: "readerCb" } });

    expect(parseJsonp(response, "readerCb")).toEqual({
      documents: [
        { id: "pdf-2", name: "A paper.pdf" },
        { id: "pdf-1", name: "Z paper.pdf" },
      ],
    });
  });

  it("returns PDF bytes only for PDFs belonging to the configured folder", () => {
    const script = createScript([
      createFile({ id: "pdf-1", name: "paper.pdf", mimeType: "application/pdf", content: "pdf" }),
      createFile({
        id: "pdf-2",
        name: "other.pdf",
        mimeType: "application/pdf",
        parentId: "another-folder",
      }),
    ]);

    const response = script.doGet({
      parameter: { action: "file", id: "pdf-1", callback: "readerCb" },
    });
    expect(parseJsonp(response, "readerCb").base64).toBe("cGRm");

    const outsideFolder = script.doGet({
      parameter: { action: "file", id: "pdf-2", callback: "readerCb" },
    });
    expect(parseJsonp(outsideFolder, "readerCb")).toHaveProperty("error");
    expect(script.console.error).toHaveBeenCalledOnce();
  });

  it("rejects invalid JSONP callbacks", () => {
    const script = createScript([]);
    const response = script.doGet({
      parameter: { action: "list", callback: "readerCb();alert(1)" },
    });

    expect(response.mimeType).toBe("text/plain");
    expect(response.text).toContain("valid callback");
  });
});
