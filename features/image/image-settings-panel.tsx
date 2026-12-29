"use client";

import type { CSSProperties } from "react";
import { isLossyFormat } from "@/lib/image/encoders";
import type { ImageProcessOptions } from "@/types/media";
import { Button } from "@/components/ui/button";
import { Field, SettingsSection } from "@/components/ui/field";
import { LinkIcon, UnlinkIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type ImageSettingsPanelProps = {
  options: ImageProcessOptions;
  onChange: (options: Partial<ImageProcessOptions>) => void;
};

export function ImageSettingsPanel({ options, onChange }: ImageSettingsPanelProps) {
  const supportsQuality = isLossyFormat(options.outputFormat);
  const isTargetSizeMode = options.compression.mode === "targetSize";

  const updateCompression = (patch: Partial<ImageProcessOptions["compression"]>) =>
    onChange({ compression: { ...options.compression, ...patch } });

  return (
    <div className="flex flex-col gap-10">
      <SettingsSection title="이미지 형식">
        <Field label="형식">
          <Select
            aria-label="이미지 형식"
            value={options.outputFormat}
            options={[
              { value: "jpg", label: "JPG - 호환성" },
              { value: "png", label: "PNG - 무손실" },
              { value: "webp", label: "WEBP - 범용 권장" },
              { value: "avif", label: "AVIF - 사진에 최적" },
            ]}
            onChange={(event) => onChange({ outputFormat: event.currentTarget.value as ImageProcessOptions["outputFormat"] })}
          />
        </Field>
        {options.outputFormat === "avif" ? (
          <p className="text-sm leading-5 text-muted-foreground">
            사진은 WEBP보다 20~30% 작아지지만, UI 스크린샷처럼 평면적인 이미지는 오히려 커질 수 있습니다. 인코딩도 WEBP보다 3~5배
            느립니다.
          </p>
        ) : null}
        {isTargetSizeMode ? null : (
          <Field label={`품질 ${options.quality}`}>
            <input
              className="slider h-11 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 xl:h-8"
              disabled={!supportsQuality}
              style={{ "--slider-fill": `${options.quality}%` } as CSSProperties}
              type="range"
              min={1}
              max={100}
              value={options.quality}
              onChange={(event) => onChange({ quality: Number(event.currentTarget.value) })}
            />
          </Field>
        )}
        {options.outputFormat === "jpg" ? (
          <Field label="투명한 부분을 채울 색">
            <Input
              type="color"
              value={options.backgroundColor}
              onChange={(event) => onChange({ backgroundColor: event.currentTarget.value })}
            />
          </Field>
        ) : null}
      </SettingsSection>

      <SettingsSection title="압축">
        <Field label="압축 방식">
          <Select
                        value={options.compression.mode}
            options={[
              { value: "quality", label: "품질 직접 지정" },
              { value: "targetSize", label: "목표 용량에 자동 맞춤" },
            ]}
            onChange={(event) =>
              updateCompression({ mode: event.currentTarget.value as ImageProcessOptions["compression"]["mode"] })
            }
          />
        </Field>
        {isTargetSizeMode ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="목표 용량 (KB)">
                <Input
                    inputMode="numeric"
                  min={1}
                  type="number"
                  value={options.compression.targetSizeKb ?? ""}
                  onChange={(event) =>
                    updateCompression({
                      targetSizeKb: event.currentTarget.value ? Number(event.currentTarget.value) : undefined,
                    })
                  }
                />
              </Field>
              <Field label="최소 품질">
                <Input
                    inputMode="numeric"
                  min={1}
                  max={100}
                  type="number"
                  value={options.compression.minQuality}
                  onChange={(event) => updateCompression({ minQuality: Number(event.currentTarget.value) })}
                />
              </Field>
            </div>
            <p className="text-sm leading-5 text-muted-foreground">
              {supportsQuality
                ? `해상도는 유지한 채 품질을 ${options.compression.minQuality}까지 낮춰가며 목표 용량을 맞춥니다.`
                : "PNG는 무손실이라 목표 용량을 보장할 수 없습니다. WEBP 또는 AVIF를 사용해 주세요."}
            </p>
          </>
        ) : null}
      </SettingsSection>

      <SettingsSection title="크기">
        <Field label="크기 조절 방식">
          <Select
            value={options.resize.mode}
            options={[
              { value: "original", label: "원본 그대로" },
              { value: "percent", label: "비율로 줄이기·늘리기" },
              { value: "dimensions", label: "가로·세로 직접 입력" },
              { value: "preset", label: "정해진 크기" },
            ]}
            onChange={(event) =>
              onChange({
                resize: {
                  ...options.resize,
                  mode: event.currentTarget.value as ImageProcessOptions["resize"]["mode"],
                },
              })
            }
          />
        </Field>
        {options.resize.mode === "percent" ? (
          <Field label="비율">
            <Select
              value={String(options.resize.percent ?? 100)}
              options={[25, 50, 75, 100, 150, 200].map((value) => ({ value: String(value), label: `${value}%` }))}
              onChange={(event) =>
                onChange({
                  resize: {
                    ...options.resize,
                    percent: Number(event.currentTarget.value) as ImageProcessOptions["resize"]["percent"],
                  },
                })
              }
            />
          </Field>
        ) : null}
        {options.resize.mode === "preset" ? (
          <Field label="용도">
            <Select
              value={options.resize.preset ?? "blog"}
              options={[
                { value: "thumbnail", label: "썸네일" },
                { value: "blog", label: "블로그" },
                { value: "social", label: "SNS" },
                { value: "banner", label: "웹 배너" },
              ]}
              onChange={(event) =>
                onChange({
                  resize: {
                    ...options.resize,
                    preset: event.currentTarget.value as ImageProcessOptions["resize"]["preset"],
                  },
                })
              }
            />
          </Field>
        ) : null}
        {options.resize.mode === "dimensions" ? (
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
            <Field label="가로 (px)">
              <Input
                inputMode="numeric"
                min={1}
                type="number"
                value={options.resize.width ?? ""}
                onChange={(event) =>
                  onChange({
                    resize: {
                      ...options.resize,
                      width: event.currentTarget.value ? Number(event.currentTarget.value) : undefined,
                    },
                  })
                }
              />
            </Field>
            <Button
              aria-label="이미지 비율 연결"
              aria-pressed={options.resize.maintainAspectRatio}
              className="size-12 xl:size-11"
              size="icon"
              title={options.resize.maintainAspectRatio ? "비율 연결 해제" : "비율 연결"}
              type="button"
              variant={options.resize.maintainAspectRatio ? "soft" : "secondary"}
              onClick={() =>
                onChange({
                  resize: {
                    ...options.resize,
                    maintainAspectRatio: !options.resize.maintainAspectRatio,
                  },
                })
              }
            >
              {options.resize.maintainAspectRatio ? <LinkIcon /> : <UnlinkIcon />}
            </Button>
            <Field label="세로 (px)">
              <Input
                inputMode="numeric"
                min={1}
                type="number"
                value={options.resize.height ?? ""}
                onChange={(event) =>
                  onChange({
                    resize: {
                      ...options.resize,
                      height: event.currentTarget.value ? Number(event.currentTarget.value) : undefined,
                    },
                  })
                }
              />
            </Field>
          </div>
        ) : null}
        <div className="flex min-h-11 items-center justify-between gap-3">
          <span className="text-[15px] font-medium text-ink">가로세로 비율 유지</span>
          <Switch
            aria-label="이미지 가로세로 비율 유지"
            checked={options.resize.maintainAspectRatio}
            onCheckedChange={(checked) =>
              onChange({
                resize: {
                  ...options.resize,
                  maintainAspectRatio: checked,
                },
              })
            }
          />
        </div>
      </SettingsSection>
    </div>
  );
}
