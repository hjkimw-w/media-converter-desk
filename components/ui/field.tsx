import * as React from "react";

/** 이름표가 붙은 입력 한 칸. `<label>`로 감싸 이름표를 눌러도 입력칸이 선택됩니다. */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-medium text-body">{label}</span>
      {children}
    </label>
  );
}

/** 설정 시트의 한 묶음. 테두리 대신 묶음 사이 여백으로 구분합니다. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h3 className="text-[17px] font-bold leading-6 text-ink">{title}</h3>
        {description ? <p className="mt-0.5 text-sm leading-5 text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
