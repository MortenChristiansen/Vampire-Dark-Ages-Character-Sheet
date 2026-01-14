export type OpenedFile = {
  handle: FileSystemFileHandle;
  name: string;
};

type PermissionState = "granted" | "denied" | "prompt";

type PickerAccept = Record<string, string[]>;
type PickerType = { description?: string; accept: PickerAccept };
type OpenPickerOptions = { multiple?: boolean; types?: PickerType[] };
type SavePickerOptions = {
  suggestedName?: string;
  types?: PickerType[];
};

export const isFileSystemAccessSupported = (): boolean => {
  return typeof window !== "undefined" && "showOpenFilePicker" in window;
};

export const openJsonFile = async (): Promise<{
  file: OpenedFile;
  text: string;
}> => {
  if (!isFileSystemAccessSupported()) {
    throw new Error("File System Access API is not supported in this browser.");
  }

  const picker = window as unknown as {
    showOpenFilePicker: (
      options: OpenPickerOptions
    ) => Promise<FileSystemFileHandle[]>;
  };

  const [handle] = await picker.showOpenFilePicker({
    multiple: false,
    types: [
      {
        description: "Character sheet (JSON)",
        accept: { "application/json": [".json"] },
      },
    ],
  });

  const file = await handle.getFile();
  const text = await file.text();

  return {
    file: { handle, name: file.name },
    text,
  };
};

export const readTextFromHandle = async (
  handle: FileSystemFileHandle
): Promise<{ name: string; text: string }> => {
  const file = await handle.getFile();
  return { name: file.name, text: await file.text() };
};

export const ensureReadWritePermission = async (
  handle: FileSystemFileHandle
): Promise<boolean> => {
  const h = handle as unknown as {
    queryPermission?: (options: { mode: "readwrite" }) => Promise<PermissionState>;
    requestPermission?: (
      options: { mode: "readwrite" }
    ) => Promise<PermissionState>;
  };

  // If the browser doesn't expose permissions APIs, just try to use the handle.
  if (!h.queryPermission) return true;

  try {
    const existing = await h.queryPermission({ mode: "readwrite" });
    if (existing === "granted") return true;
    if (!h.requestPermission) return false;
    const requested = await h.requestPermission({ mode: "readwrite" });
    return requested === "granted";
  } catch {
    return false;
  }
};

export const saveJsonFile = async (
  handle: FileSystemFileHandle,
  text: string
) => {
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
};

export const saveJsonFileAs = async (
  suggestedName: string,
  text: string
): Promise<OpenedFile> => {
  if (!("showSaveFilePicker" in window)) {
    // Fallback: trigger download
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = suggestedName;
    a.click();
    URL.revokeObjectURL(url);
    return Promise.reject(
      new Error("Save picker unavailable; downloaded file instead.")
    );
  }

  const picker = window as unknown as {
    showSaveFilePicker: (
      options: SavePickerOptions
    ) => Promise<FileSystemFileHandle>;
  };

  const handle = await picker.showSaveFilePicker({
    suggestedName,
    types: [
      {
        description: "Character sheet (JSON)",
        accept: { "application/json": [".json"] },
      },
    ],
  });

  await saveJsonFile(handle, text);
  return { handle, name: suggestedName };
};
