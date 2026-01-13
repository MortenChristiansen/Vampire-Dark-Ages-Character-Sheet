export type OpenedFile = {
  handle: FileSystemFileHandle;
  name: string;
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

  const [handle] = await (window as any).showOpenFilePicker({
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

  const handle = await (window as any).showSaveFilePicker({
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
