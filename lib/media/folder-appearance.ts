/**
 * 최상위 폴더를 구분하는 색상(hue). 앞의 색부터 서로 멀리 떨어지게 두었습니다.
 * 선택을 뜻하는 파랑과 오류를 뜻하는 빨강은 헷갈리지 않도록 뺐습니다.
 */
export const FOLDER_TINT_HUES = [268, 160, 32, 325, 190, 90];

/**
 * 폴더별 색을 정합니다. 이미 색이 있는 폴더는 그대로 두어, 순서를 바꾸거나
 * 다른 폴더를 지워도 사용자가 외운 색이 바뀌지 않습니다.
 */
export function assignFolderTints(folderKeys: string[], previous: ReadonlyMap<string, number>) {
  const tints = new Map(folderKeys.flatMap((key) => (previous.has(key) ? [[key, previous.get(key)!] as const] : [])));

  folderKeys.forEach((key) => {
    if (!tints.has(key)) {
      tints.set(key, getLeastUsedHue([...tints.values()]));
    }
  });

  return tints;
}

function getLeastUsedHue(usedHues: number[]) {
  const countUses = (hue: number) => usedHues.filter((usedHue) => usedHue === hue).length;

  return FOLDER_TINT_HUES.reduce((best, hue) => (countUses(hue) < countUses(best) ? hue : best));
}

/** 목록이 좁아 행이 눌리므로 이보다 깊은 폴더는 더 들여쓰지 않습니다. */
const MAX_FOLDER_DEPTH = 3;

export type FolderGuide = {
  /** 들여쓰기 단계. 최상위 폴더 바로 아래 파일 묶음은 0, 하위 폴더는 1부터입니다. */
  depth: number;
  /** 같은 단계에서 이어지는 폴더가 더 없는지. 여기서 선이 안쪽으로 꺾여 끝납니다. */
  isLast: boolean;
  /** 이 폴더 옆을 지나 아래로 계속 이어지는 바깥 단계의 선. */
  openLevels: number[];
  /** 바로 뒤에 안쪽 폴더가 있을 때 그 폴더로 내려가는 선의 단계. */
  childLevel?: number;
};

/**
 * 하위 폴더 왼쪽에 그을 선을 정합니다. `paths`는 화면에 보이는 순서(안쪽 폴더가 바로 뒤)여야 하고,
 * 최상위 폴더 바로 아래 파일 묶음은 빈 문자열입니다.
 */
export function getFolderGuides(paths: string[]): FolderGuide[] {
  const depths = paths.map((path) => Math.min(path.split("/").filter(Boolean).length, MAX_FOLDER_DEPTH));
  const isLineOpenAfter = (index: number, level: number) =>
    depths.slice(index + 1).find((nextDepth) => nextDepth <= level) === level;

  return depths.map((depth, index) => ({
    depth,
    isLast: !isLineOpenAfter(index, depth),
    openLevels: Array.from({ length: Math.max(depth - 1, 0) }, (_, level) => level + 1).filter((level) =>
      isLineOpenAfter(index, level),
    ),
    childLevel: depths[index + 1] > depth ? depth + 1 : undefined,
  }));
}
