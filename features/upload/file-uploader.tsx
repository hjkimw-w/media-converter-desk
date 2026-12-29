"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AddMediaGraphic } from "@/components/ui/graphics";
import { FilePlusIcon, FolderPlusIcon } from "@/components/ui/icons";
import { ACCEPTED_MEDIA_MIME_TYPES } from "@/constants/media";
import { markFilesAsFolderUpload, markFolderSelectionFiles } from "@/lib/media/folders";
import { cn } from "@/lib/utils";

type FileUploaderProps = {
  onFilesSelected: (files: File[]) => void;
  /** 이미 파일이 있을 때. 안내를 접고 추가 버튼만 남겨 목록에 자리를 내줍니다. */
  isCompact?: boolean;
};

type FileSystemEntry = {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath?: string;
};

type FileSystemFileEntry = FileSystemEntry & {
  file: (success: (file: File) => void, error?: (error: DOMException) => void) => void;
};

type FileSystemDirectoryEntry = FileSystemEntry & {
  createReader: () => {
    readEntries: (success: (entries: FileSystemEntry[]) => void, error?: (error: DOMException) => void) => void;
  };
};

type DataTransferItemWithEntry = DataTransferItem & {
  webkitGetAsEntry?: () => FileSystemEntry | null;
};

/**
 * File System Access API. lib.dom에 `showDirectoryPicker`가 없어 필요한 만큼만 선언합니다.
 * Chromium 계열에만 있어 사용 전에 반드시 존재 여부를 확인합니다.
 */
type DirectoryHandle = {
  kind: "directory";
  name: string;
  values: () => AsyncIterableIterator<DirectoryHandle | FileHandle>;
};

type FileHandle = {
  kind: "file";
  name: string;
  getFile: () => Promise<File>;
};

type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (options?: { mode?: "read" | "readwrite" }) => Promise<DirectoryHandle>;
};

function getDirectoryPicker() {
  if (typeof window === "undefined") {
    return undefined;
  }

  return (window as DirectoryPickerWindow).showDirectoryPicker;
}

export function FileUploader({ onFilesSelected, isCompact = false }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  /*
   * 디렉터리 선택기는 마운트 뒤에 판별합니다. 서버에는 window가 없어
   * 렌더 중에 확인하면 하이드레이션이 어긋납니다.
   */
  const [canPickDirectory, setCanPickDirectory] = useState(false);

  useEffect(() => setCanPickDirectory(Boolean(getDirectoryPicker())), []);

  const submitFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);

      if (files.length > 0) {
        onFilesSelected(files);
      }
    },
    [onFilesSelected],
  );

  const submitFolderFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = markFolderSelectionFiles(Array.from(fileList).filter((file) => !isHiddenOrSystemFile(file)));

      if (files.length > 0) {
        onFilesSelected(files);
      }
    },
    [onFilesSelected],
  );

  /**
   * 디렉터리 선택기로 폴더를 읽습니다.
   * `<input webkitdirectory>`와 달리 브라우저가 매번 띄우는 업로드 확인창이 없습니다.
   */
  const pickDirectory = useCallback(async () => {
    const showDirectoryPicker = getDirectoryPicker();

    if (!showDirectoryPicker) {
      return;
    }

    try {
      const handle = await showDirectoryPicker({ mode: "read" });
      const files = markFilesAsFolderUpload(await readDirectoryHandleFiles(handle, handle.name), {
        label: handle.name,
      });

      if (files.length > 0) {
        onFilesSelected(files);
      }
    } catch (error) {
      // ignore: 선택 취소(AbortError)는 정상 흐름입니다. 그 외에는 알립니다.
      if (!(error instanceof DOMException) || error.name !== "AbortError") {
        throw error;
      }
    }
  }, [onFilesSelected]);

  const submitDroppedItems = useCallback(
    async (dataTransfer: DataTransfer) => {
      const files = await collectDataTransferFiles(dataTransfer);

      if (files.length > 0) {
        onFilesSelected(files);
      }
    },
    [onFilesSelected],
  );

  /*
   * 드롭은 화면 전체에서 받습니다. 상자에서만 받으면 살짝 빗나갔을 때 브라우저가
   * 그 파일을 열어버려 담아 둔 목록이 모두 사라집니다.
   */
  useEffect(() => {
    const handleDragOver = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) {
        event.preventDefault();
        setIsDragging(true);
      }
    };
    // 화면 안에서 요소를 넘나들 때도 dragleave가 오므로, 창 밖으로 나간 경우만 끕니다.
    const handleDragLeave = (event: DragEvent) => {
      if (event.relatedTarget === null) {
        setIsDragging(false);
      }
    };
    const handleDrop = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) {
        event.preventDefault();
        setIsDragging(false);
        void submitDroppedItems(event.dataTransfer);
      }
    };

    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, [submitDroppedItems]);

  const folderButtonContent = (
    <>
      <FolderPlusIcon />
      폴더 추가
    </>
  );

  return (
    <section
      aria-label="파일 추가 영역"
      className={cn(
        "shrink-0 rounded-lg bg-card",
        isCompact
          ? "p-2 sm:p-3"
          : "flex flex-col justify-center px-5 pb-5 pt-8 text-center restoring:flex-none restoring:p-2 sm:restoring:p-3 md:min-h-0 md:flex-1 md:overflow-y-auto",
      )}
    >
      {isCompact ? null : (
        <div className="mb-6 flex flex-col items-center restoring:hidden">
          <AddMediaGraphic className="mb-5" />
          <h2 className="text-xl font-bold leading-7 text-ink">변환할 파일을 추가하세요</h2>
          <p className="mt-1 text-[15px] leading-6 text-body">
            이미지와 짧은 영상을 끌어다 놓거나 버튼으로 고르세요. 파일은 이 기기 밖으로 나가지 않습니다.
          </p>
        </div>
      )}
      <div className={cn("grid grid-cols-2 gap-2", !isCompact && "mx-auto w-full max-w-sm restoring:max-w-none")}>
        <Button
          asChild
          className="restoring:bg-link-soft restoring:text-link-deep has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card"
          variant={isCompact ? "soft" : "default"}
        >
          <label className="cursor-pointer">
            <input
              aria-label="파일 추가"
              className="sr-only"
              type="file"
              accept={ACCEPTED_MEDIA_MIME_TYPES}
              multiple
              onChange={(event) => {
                submitFiles(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
              }}
            />
            <FilePlusIcon />
            파일 추가
          </label>
        </Button>
        {canPickDirectory ? (
          <Button
            variant="secondary"
            onClick={() => {
              void pickDirectory();
            }}
          >
            {folderButtonContent}
          </Button>
        ) : (
          <Button
            asChild
            className="has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card"
            variant="secondary"
          >
            <label className="cursor-pointer">
              <input
                aria-label="폴더 추가"
                className="sr-only"
                type="file"
                multiple
                {...{ directory: "", webkitdirectory: "" }}
                onChange={(event) => {
                  submitFolderFiles(event.currentTarget.files ?? []);
                  event.currentTarget.value = "";
                }}
              />
              {folderButtonContent}
            </label>
          </Button>
        )}
      </div>
      {isDragging ? (
        <div className="pointer-events-none fixed inset-0 z-[80] animate-fade p-4">
          <div className="flex h-full animate-rise flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-link bg-link-soft/95 text-link-deep">
            <AddMediaGraphic className="w-52" />
            <p className="text-xl font-bold">놓으면 파일을 추가합니다</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

async function collectDataTransferFiles(dataTransfer: DataTransfer) {
  const items = Array.from(dataTransfer.items ?? []) as DataTransferItemWithEntry[];
  const entries = items.map((item) => item.webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[];

  if (entries.length === 0) {
    return Array.from(dataTransfer.files ?? []);
  }

  const files = await Promise.all(
    entries.map(async (entry) => {
      const entryFiles = await readEntryFiles(entry);

      if (entry.isDirectory) {
        return markFilesAsFolderUpload(entryFiles, { label: entry.name });
      }

      return entryFiles;
    }),
  );

  return files.flat();
}

/** 디렉터리 핸들을 재귀로 훑어 파일을 모읍니다. 드롭 경로와 같은 상대경로 형식을 붙입니다. */
async function readDirectoryHandleFiles(handle: DirectoryHandle, path: string): Promise<File[]> {
  const files: File[] = [];

  for await (const child of handle.values()) {
    if (isHiddenOrSystemEntry(child.name) || child.name === "__MACOSX") {
      continue;
    }

    const childPath = `${path}/${child.name}`;

    if (child.kind === "directory") {
      files.push(...(await readDirectoryHandleFiles(child, childPath)));
      continue;
    }

    files.push(withRelativePath(await child.getFile(), childPath));
  }

  return files;
}

async function readEntryFiles(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    if (isHiddenOrSystemEntry(entry.name)) {
      return [];
    }

    return [await readFileEntry(entry as FileSystemFileEntry)];
  }

  if (entry.isDirectory) {
    if (entry.name.startsWith(".") || entry.name === "__MACOSX") {
      return [];
    }

    const entries = await readDirectoryEntries(entry as FileSystemDirectoryEntry);
    const files = await Promise.all(entries.map((childEntry) => readEntryFiles(childEntry)));

    return files.flat();
  }

  return [];
}

function readFileEntry(entry: FileSystemFileEntry) {
  return new Promise<File>((resolve, reject) => {
    entry.file((file) => resolve(withRelativePath(file, entry.fullPath)), reject);
  });
}

function readDirectoryEntries(entry: FileSystemDirectoryEntry) {
  const reader = entry.createReader();
  const entries: FileSystemEntry[] = [];

  return new Promise<FileSystemEntry[]>((resolve, reject) => {
    const readBatch = () => {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(entries);
          return;
        }

        entries.push(...batch);
        readBatch();
      }, reject);
    };

    readBatch();
  });
}

function isHiddenOrSystemFile(file: File) {
  return isHiddenOrSystemEntry(file.name);
}

function isHiddenOrSystemEntry(name: string) {
  return name.startsWith(".") || name === "Thumbs.db" || name === "desktop.ini";
}

function withRelativePath(file: File, fullPath?: string) {
  const relativePath = fullPath?.replace(/^\/+/, "");

  if (!relativePath || (file as File & { webkitRelativePath?: string }).webkitRelativePath) {
    return file;
  }

  try {
    Object.defineProperty(file, "webkitRelativePath", {
      value: relativePath,
      configurable: true,
    });
  } catch {
    // Some browsers expose File as non-extensible; conversion still works without folder paths.
  }

  return file;
}
