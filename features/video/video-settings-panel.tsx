"use client";

import { getCodecsForFormat, resolveCodecForFormat } from "@/lib/ffmpeg/arguments";
import type { VideoCodec, VideoProcessOptions } from "@/types/media";
import { Button } from "@/components/ui/button";
import { Field, SettingsSection } from "@/components/ui/field";
import { LinkIcon, UnlinkIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type VideoSettingsPanelProps = {
  options: VideoProcessOptions;
  onChange: (options: Partial<VideoProcessOptions>) => void;
};

const CODEC_LABELS: Record<VideoCodec, string> = {
  h264: "H.264",
};

/** 브라우저 인코더로는 실용적인 시간 안에 끝나지 않아 선택만 막아둔 코덱입니다. */
const UNAVAILABLE_CODEC_OPTIONS = [{ value: "h265", label: "H.265 - 변환이 너무 오래 걸려 미지원", disabled: true }];

export function VideoSettingsPanel({ options, onChange }: VideoSettingsPanelProps) {
  const availableCodecs = getCodecsForFormat(options.outputFormat);
  const resolvedCodec = resolveCodecForFormat(options.outputFormat, options.videoCodec);
  const isTargetSizeMode = options.targetSizeKb !== undefined;

  return (
    <div className="flex flex-col gap-10">
      <SettingsSection title="영상 형식">
        <Field label="형식">
          <Select
            value={options.outputFormat}
            options={[
              { value: "mp4", label: "MP4" },
              { value: "webm", label: "WEBM - 브라우저 인코더 미지원", disabled: true },
              { value: "mov", label: "MOV - 준비 중", disabled: true },
              { value: "gif", label: "GIF - 준비 중", disabled: true },
            ]}
            onChange={(event) => {
              const outputFormat = event.currentTarget.value as VideoProcessOptions["outputFormat"];
              onChange({
                outputFormat,
                videoCodec: resolveCodecForFormat(outputFormat, options.videoCodec),
              });
            }}
          />
        </Field>
        <Field label="영상 코덱">
          <Select
            value={resolvedCodec}
            options={[
              ...availableCodecs.map((codec) => ({ value: codec, label: CODEC_LABELS[codec] })),
              ...UNAVAILABLE_CODEC_OPTIONS,
            ]}
            onChange={(event) => onChange({ videoCodec: event.currentTarget.value as VideoProcessOptions["videoCodec"] })}
          />
        </Field>
        {isTargetSizeMode ? null : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="비트레이트 (kbps)">
              <Input
                type="number"
                min={256}
                value={options.bitrateKbps ?? ""}
                onChange={(event) =>
                  onChange({ bitrateKbps: event.currentTarget.value ? Number(event.currentTarget.value) : undefined })
                }
              />
            </Field>
            <Field label="CRF (낮을수록 고화질)">
              <Input
                type="number"
                min={18}
                max={40}
                value={options.crf ?? ""}
                onChange={(event) => onChange({ crf: event.currentTarget.value ? Number(event.currentTarget.value) : undefined })}
              />
            </Field>
          </div>
        )}
        <Field label="영상 목표 용량 (KB)">
          <Input
            inputMode="numeric"
            min={1}
            placeholder="비우면 위 설정을 사용합니다"
            type="number"
            value={options.targetSizeKb ?? ""}
            onChange={(event) =>
              onChange({ targetSizeKb: event.currentTarget.value ? Number(event.currentTarget.value) : undefined })
            }
          />
        </Field>
      </SettingsSection>

      <SettingsSection title="오디오">
        <Field label="오디오 처리">
          <Select
                        value={options.audio.mode}
            options={[
              { value: "keep", label: "원본 유지" },
              { value: "compress", label: "비트레이트 지정" },
              { value: "remove", label: "오디오 제거" },
            ]}
            onChange={(event) =>
              onChange({ audio: { ...options.audio, mode: event.currentTarget.value as VideoProcessOptions["audio"]["mode"] } })
            }
          />
        </Field>
        {options.audio.mode === "remove" ? null : (
          <Field label="오디오 비트레이트 (kbps)">
            <Input
              type="number"
              min={32}
              max={320}
              value={options.audio.bitrateKbps ?? ""}
              onChange={(event) =>
                onChange({
                  audio: {
                    ...options.audio,
                    bitrateKbps: event.currentTarget.value ? Number(event.currentTarget.value) : undefined,
                  },
                })
              }
            />
          </Field>
        )}
        {options.audio.mode === "keep" ? (
          <p className="text-sm leading-5 text-muted-foreground">
            원본 오디오 스트림을 그대로 복사합니다. MP4가 담을 수 없는 코덱이면 변환이 실패하니, 그럴 땐 비트레이트 지정을 사용하세요.
          </p>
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
                  mode: event.currentTarget.value as VideoProcessOptions["resize"]["mode"],
                },
              })
            }
          />
        </Field>
        {options.resize.mode === "percent" ? (
          <Field label="비율">
            <Select
              value={String(options.resize.percent ?? 100)}
              options={[25, 50, 75, 100].map((value) => ({ value: String(value), label: `${value}%` }))}
              onChange={(event) =>
                onChange({
                  resize: {
                    ...options.resize,
                    percent: Number(event.currentTarget.value) as VideoProcessOptions["resize"]["percent"],
                  },
                })
              }
            />
          </Field>
        ) : null}
        {options.resize.mode === "preset" ? (
          <Field label="용도">
            <Select
              value={options.resize.preset ?? "720p"}
              options={[
                { value: "1080p", label: "1080p" },
                { value: "720p", label: "720p" },
                { value: "480p", label: "480p" },
              ]}
              onChange={(event) =>
                onChange({
                  resize: {
                    ...options.resize,
                    preset: event.currentTarget.value as VideoProcessOptions["resize"]["preset"],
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
                type="number"
                min={1}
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
              aria-label="영상 비율 연결"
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
                type="number"
                min={1}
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
            aria-label="영상 가로세로 비율 유지"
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
