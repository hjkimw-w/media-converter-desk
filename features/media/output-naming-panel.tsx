"use client";

import { Button } from "@/components/ui/button";
import { Field, SettingsSection } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createOutputFilename } from "@/lib/media/filenames";
import type { UploadedMedia } from "@/types/media";

type OutputNamingPanelProps = {
  template: string;
  checkedCount: number;
  selectedItem?: UploadedMedia;
  outputFormat?: string;
  onTemplateChange: (template: string) => void;
  onApplyToChecked: () => void;
};

const TOKENS = ["{name}", "{width}", "{height}", "{format}", "{index}"];

export function OutputNamingPanel({
  template,
  checkedCount,
  selectedItem,
  outputFormat,
  onTemplateChange,
  onApplyToChecked,
}: OutputNamingPanelProps) {
  const previewName = selectedItem
    ? createOutputFilename({
        originalName: selectedItem.name,
        format: outputFormat ?? getResultFormat(selectedItem),
        width: selectedItem.result?.width ?? selectedItem.metadata?.width,
        height: selectedItem.result?.height ?? selectedItem.metadata?.height,
        index: 1,
        template,
      })
    : "파일을 선택하면 미리보기가 표시됩니다.";

  return (
    <SettingsSection description="아래 조각을 넣어 결과 파일 이름을 정합니다." title="파일 이름">
      <Field label="파일 이름 규칙">
        <Input value={template} onChange={(event) => onTemplateChange(event.target.value)} />
      </Field>
      <ul aria-label="넣을 수 있는 조각" className="flex flex-wrap gap-1.5">
        {TOKENS.map((token) => (
          <li key={token} className="rounded-xs bg-secondary px-2 py-1 text-[13px] font-medium text-body">
            {token}
          </li>
        ))}
      </ul>
      <p className="break-all text-sm text-muted-foreground">
        미리보기 <span className="ml-1 font-semibold text-ink">{previewName}</span>
      </p>
      <Button disabled={checkedCount === 0} variant="secondary" onClick={onApplyToChecked}>
        체크 항목에 적용
      </Button>
    </SettingsSection>
  );
}

function getResultFormat(item: UploadedMedia) {
  const resultExtension = item.result?.outputName.split(".").pop();

  if (resultExtension) {
    return resultExtension.toLowerCase();
  }

  if (item.type === "video") {
    return "mp4";
  }

  return "webp";
}
