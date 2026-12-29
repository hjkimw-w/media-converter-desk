"use client";

import { Field, SettingsSection } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getArchiveFilename } from "@/lib/media/archive";

type ArchiveNamingPanelProps = {
  archiveName: string;
  onArchiveNameChange: (name: string) => void;
};

export function ArchiveNamingPanel({ archiveName, onArchiveNameChange }: ArchiveNamingPanelProps) {
  return (
    <SettingsSection description="여러 결과를 한꺼번에 받을 때 쓰는 이름입니다." title="ZIP 이름">
      <Field label="ZIP 파일 이름">
        <Input value={archiveName} onChange={(event) => onArchiveNameChange(event.target.value)} />
      </Field>
      <p className="break-all text-sm text-muted-foreground">
        미리보기 <span className="ml-1 font-semibold text-ink">{getArchiveFilename(archiveName)}</span>
      </p>
    </SettingsSection>
  );
}
