"use client";

import { SettingsSection } from "@/components/ui/field";
import { PencilIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { DEFAULT_ARCHIVE_NAME, getArchiveFilename } from "@/lib/media/archive";
import { cn } from "@/lib/utils";

type ArchiveNamingPanelProps = {
  archiveName: string;
  onArchiveNameChange: (name: string) => void;
};

export function ArchiveNamingPanel({ archiveName, onArchiveNameChange }: ArchiveNamingPanelProps) {
  return (
    <SettingsSection description="여러 결과를 한꺼번에 받을 때 쓰는 이름입니다." title="결과 zip 이름">
      <Input
        aria-label="결과 zip 이름"
        placeholder={DEFAULT_ARCHIVE_NAME}
        value={archiveName}
        onChange={(event) => onArchiveNameChange(event.target.value)}
      />
      <p className="break-all text-sm text-muted-foreground">
        미리보기 <span className="ml-1 font-semibold text-ink">{getArchiveFilename(archiveName)}</span>
      </p>
    </SettingsSection>
  );
}

/** 파일 목록에서 바로 고치는 결과 zip 이름. 옆의 버튼과 달리 고칠 수 있는 칸임을 테두리와 연필로 알립니다. */
export function ArchiveNameField({ archiveName, className, onArchiveNameChange }: ArchiveNamingPanelProps & { className?: string }) {
  return (
    <label
      className={cn(
        "flex h-11 min-w-0 cursor-text items-center gap-2 rounded-sm bg-card px-3 text-sm ring-1 ring-inset ring-border transition-shadow duration-150 hover:ring-input has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring xl:h-9",
        className,
      )}
      title={getArchiveFilename(archiveName)}
    >
      <span className="shrink-0 font-semibold text-ink">결과 zip 이름</span>
      <Input
        className="h-full text-ellipsis rounded-none bg-transparent px-0 text-body focus-visible:ring-0 xl:h-full xl:text-sm"
        placeholder={DEFAULT_ARCHIVE_NAME}
        value={archiveName}
        onChange={(event) => onArchiveNameChange(event.target.value)}
      />
      <PencilIcon className="size-4 shrink-0 text-muted-foreground" />
    </label>
  );
}
