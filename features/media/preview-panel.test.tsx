import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_IMAGE_OPTIONS } from "@/constants/media";
import { getImageSettingsSummary } from "@/lib/media/settings-summary";
import { PreviewPanel } from "./preview-panel";
import type { ImageProcessOptions, UploadedMedia } from "@/types/media";

describe("PreviewPanel", () => {
  it("renders before and after metadata below the preview panes", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const table = screen.getByRole("table", { name: "원본과 결과 파일 정보" });

    expect(within(table).getByRole("row", { name: "해상도 640 x 480 320 x 240" })).toBeInTheDocument();
    expect(screen.getByText("640 x 480")).toBeInTheDocument();
    expect(screen.getByText("320 x 240")).toBeInTheDocument();
    expect(screen.getByText("sample-320x240.webp")).toBeInTheDocument();
  });

  it("shows an after metadata placeholder before conversion", () => {
    const item = createConvertedImage();
    delete item.result;

    render(<PreviewPanel item={item} />);

    expect(screen.getByText("변환 후 표시")).toBeInTheDocument();
  });

  it("supports zooming the preview media and returning to fit", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    expect(zoomInput).toHaveValue("100");

    fireEvent.click(screen.getByRole("button", { name: "확대" }));
    expect(zoomInput).toHaveValue("110");
    expect(screen.getAllByAltText("sample.png")[0]).toHaveStyle({ width: "110%", height: "110%" });

    fireEvent.click(screen.getByRole("button", { name: "축소" }));
    expect(zoomInput).toHaveValue("100");

    fireEvent.click(screen.getByRole("button", { name: "화면에 맞추기" }));
    expect(zoomInput).toHaveValue("100");
  });

  it("큰 조정 버튼은 100%p씩 움직여야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.click(screen.getByRole("button", { name: "100% 확대" }));
    expect(zoomInput).toHaveValue("200");

    fireEvent.click(screen.getByRole("button", { name: "100% 확대" }));
    expect(zoomInput).toHaveValue("300");

    fireEvent.click(screen.getByRole("button", { name: "100% 축소" }));
    expect(zoomInput).toHaveValue("200");

    // 미세 조정(10%p)보다 크게 움직여야 한다.
    fireEvent.click(screen.getByRole("button", { name: "확대" }));
    expect(zoomInput).toHaveValue("210");
  });

  it("확대율을 직접 입력하면 미리보기에 반영해야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.change(zoomInput, { target: { value: "325" } });
    fireEvent.blur(zoomInput);

    expect(zoomInput).toHaveValue("325");
    expect(screen.getAllByAltText("sample.png")[0]).toHaveStyle({ width: "325%", height: "325%" });
  });

  it("허용 범위를 벗어난 입력은 잘라내야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.change(zoomInput, { target: { value: "9999" } });
    fireEvent.blur(zoomInput);
    expect(zoomInput).toHaveValue("1000");

    fireEvent.change(zoomInput, { target: { value: "1" } });
    fireEvent.blur(zoomInput);
    expect(zoomInput).toHaveValue("50");
  });

  it("입력을 비우고 포커스를 잃으면 직전 배율을 유지해야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.click(screen.getByRole("button", { name: "확대" }));
    fireEvent.change(zoomInput, { target: { value: "" } });
    fireEvent.blur(zoomInput);

    expect(zoomInput).toHaveValue("110");
  });

  it("allows preview zooming up to 1000 percent", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomIn = screen.getByRole("button", { name: "확대" });

    for (let index = 0; index < 90; index += 1) {
      fireEvent.click(zoomIn);
    }

    expect(screen.getByLabelText("확대 비율")).toHaveValue("1000");
    expect(zoomIn).toBeDisabled();
    expect(screen.getAllByAltText("sample.png")[0]).toHaveStyle({ width: "1000%", height: "1000%" });
  });

  it("pans zoomed preview media with pointer drag on both axes", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    fireEvent.click(screen.getByRole("button", { name: "확대" }));
    const frame = screen.getAllByTestId("media-preview-frame")[0];

    Object.defineProperty(frame, "scrollLeft", { configurable: true, value: 80, writable: true });
    Object.defineProperty(frame, "scrollTop", { configurable: true, value: 60, writable: true });

    firePointerDown(frame, { clientX: 200, clientY: 200 });
    firePointerMove(frame, { clientX: 160, clientY: 150 });
    fireEvent.pointerUp(frame);

    expect(frame.scrollLeft).toBe(120);
    expect(frame.scrollTop).toBe(110);
    expect(frame).toHaveClass("cursor-grab");
  });

  it("syncs original and result preview pan positions while zoomed", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    fireEvent.click(screen.getByRole("button", { name: "확대" }));
    const [originalFrame, resultFrame] = screen.getAllByTestId("media-preview-frame");

    setScrollState(originalFrame, {
      clientHeight: 400,
      clientWidth: 500,
      scrollHeight: 800,
      scrollLeft: 100,
      scrollTop: 80,
      scrollWidth: 1000,
    });
    setScrollState(resultFrame, {
      clientHeight: 800,
      clientWidth: 1000,
      scrollHeight: 1600,
      scrollLeft: 0,
      scrollTop: 0,
      scrollWidth: 2000,
    });

    firePointerDown(originalFrame, { clientX: 200, clientY: 200 });
    firePointerMove(originalFrame, { clientX: 100, clientY: 150 });
    fireEvent.pointerUp(originalFrame);

    expect(originalFrame.scrollLeft).toBe(200);
    expect(originalFrame.scrollTop).toBe(130);
    expect(resultFrame.scrollLeft).toBe(400);
    expect(resultFrame.scrollTop).toBe(260);
  });

  it("확대하면 두 프레임의 스크롤을 중앙 기준으로 다시 잡아야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const [originalFrame, resultFrame] = screen.getAllByTestId("media-preview-frame");
    const frameSize = {
      clientHeight: 200,
      clientWidth: 400,
      scrollHeight: 200,
      scrollLeft: 0,
      scrollTop: 0,
      scrollWidth: 400,
    };

    setScrollState(originalFrame, frameSize);
    setScrollState(resultFrame, frameSize);

    // 100% → 200%. 중앙(내용 좌표 200·100)이 두 배가 되므로 그만큼 스크롤이 밀려야 한다.
    fireEvent.click(screen.getByRole("button", { name: "100% 확대" }));

    expect(originalFrame.scrollLeft).toBe(200);
    expect(originalFrame.scrollTop).toBe(100);
    expect(resultFrame.scrollLeft).toBe(200);
    expect(resultFrame.scrollTop).toBe(100);
  });

  it("축소해서 원래 크기로 돌아오면 스크롤이 처음 위치로 돌아와야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const [originalFrame] = screen.getAllByTestId("media-preview-frame");

    setScrollState(originalFrame, {
      clientHeight: 200,
      clientWidth: 400,
      scrollHeight: 200,
      scrollLeft: 0,
      scrollTop: 0,
      scrollWidth: 400,
    });

    fireEvent.click(screen.getByRole("button", { name: "100% 확대" }));
    fireEvent.click(screen.getByRole("button", { name: "100% 축소" }));

    expect(originalFrame.scrollLeft).toBe(0);
    expect(originalFrame.scrollTop).toBe(0);
  });

  describe("이미지 위에서 스크롤할 때", () => {
    const frameSize = { clientHeight: 200, clientWidth: 400, scrollHeight: 200, scrollLeft: 0, scrollTop: 0, scrollWidth: 400 };

    function setup() {
      render(<PreviewPanel item={createConvertedImage()} />);
      const frames = screen.getAllByTestId("media-preview-frame");
      frames.forEach((frame) => setScrollState(frame, frameSize));

      return { frames, zoomInput: screen.getByLabelText("확대 비율") };
    }

    it("위로 굴리면 확대하고 아래로 굴리면 축소하며 페이지는 스크롤하지 않아야 한다", () => {
      const { frames, zoomInput } = setup();

      // fireEvent는 preventDefault가 불리면 false를 돌려줍니다.
      expect(fireEvent.wheel(frames[0], { deltaY: -500 })).toBe(false);
      expect(zoomInput).toHaveValue("200");
      fireEvent.wheel(frames[1], { deltaY: 500 });
      expect(zoomInput).toHaveValue("100");
    });

    it("두 이미지 모두 마우스가 가리키는 지점이 제자리에 있어야 한다", () => {
      const { frames } = setup();

      fireEvent.wheel(frames[0], { clientX: 100, clientY: 150, deltaY: -500 });

      // 가리킨 지점(100, 150)은 두 배가 되면 (200, 300)이므로 그 차이만큼 밀려야 합니다.
      frames.forEach((frame) => expect([frame.scrollLeft, frame.scrollTop]).toEqual([100, 150]));
    });

    it("크게 축소해도 브라우저가 스크롤을 자르기 전 위치를 기준으로 맞춰야 한다", () => {
      const { frames, zoomInput } = setup();
      fireEvent.wheel(frames[0], { deltaY: -1000 });
      expect(zoomInput).toHaveValue("400");

      frames.forEach((frame) => {
        // 내용이 줄면 스크롤 위치도 남은 범위 안으로 잘리는 브라우저 동작을 흉내 냅니다.
        let scrollTop = 600;
        const getMax = () => (frame.clientHeight * parseFloat(frame.querySelector("img")!.style.height)) / 100 - frame.clientHeight;
        Object.defineProperty(frame, "scrollTop", {
          configurable: true,
          get: () => (scrollTop = Math.min(scrollTop, getMax())),
          set: (value: number) => (scrollTop = value),
        });
      });
      fireEvent.wheel(frames[0], { clientY: 200, deltaY: 500 });

      // 맨 아래(800)를 가리키고 반으로 줄이면 그 지점은 400이므로 스크롤은 200이어야 합니다.
      frames.forEach((frame) => expect(frame.scrollTop).toBe(200));
    });

    it("트랙패드처럼 조금씩 굴려도 배율이 쌓여야 한다", () => {
      const { frames, zoomInput } = setup();

      for (let index = 0; index < 250; index += 1) {
        fireEvent.wheel(frames[0], { deltaY: -2 });
      }

      expect(zoomInput).toHaveValue("200");
    });

    it.each([
      ["좌우로 밀 때", { deltaX: 80, deltaY: 10 }],
      ["브라우저 확대 조합일 때", { ctrlKey: true, deltaY: -100 }],
    ])("%s는 브라우저 동작을 막지 않아야 한다", (_label, init) => {
      const { frames, zoomInput } = setup();

      expect(fireEvent.wheel(frames[0], init)).toBe(true);
      expect(zoomInput).toHaveValue("100");
    });

    it("모바일 너비에서는 배율을 바꾸지 않아야 한다", () => {
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(max-width: 767px)" }));
      const { frames, zoomInput } = setup();

      expect(fireEvent.wheel(frames[0], { deltaY: -500 })).toBe(true);
      expect(zoomInput).toHaveValue("100");
      vi.unstubAllGlobals();
    });
  });

  describe("이미지에 마우스를 올릴 때", () => {
    const mouse = { pointerType: "mouse" };
    const isHintVisible = () => screen.getByTestId("zoom-hint").dataset.visible === "true";
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    const getFrames = () => screen.getAllByTestId("media-preview-frame");
    const leavePreview = () => fireEvent.pointerLeave(screen.getByTestId("preview-panes"), mouse);
    const hover = (target: HTMLElement, init: PointerEventInit = mouse) => {
      fireEvent.pointerMove(target, init);
      wait(500);
    };

    beforeEach(() => {
      vi.useFakeTimers();
      sessionStorage.clear();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    it("잠시 머물면 스크롤 확대 안내를 보여준 뒤 숨겨야 한다", () => {
      render(<PreviewPanel item={createConvertedImage()} />);

      hover(getFrames()[0]);
      expect(isHintVisible()).toBe(true);

      wait(3000);
      expect(isHintVisible()).toBe(false);
    });

    it("지나가기만 하면 띄우지 않고, 다음에 머물 때 보여야 한다", () => {
      render(<PreviewPanel item={createConvertedImage()} />);

      fireEvent.pointerMove(getFrames()[0], mouse);
      wait(100);
      leavePreview();
      wait(3000);
      expect(isHintVisible()).toBe(false);

      hover(getFrames()[0]);
      expect(isHintVisible()).toBe(true);
    });

    it("한 번 보여준 뒤에는 다시 들어오거나 새로고침해도 띄우지 않아야 한다", () => {
      const { unmount } = render(<PreviewPanel item={createConvertedImage()} />);
      hover(getFrames()[0]);
      wait(3000);

      leavePreview();
      hover(getFrames()[1]);
      expect(isHintVisible()).toBe(false);

      unmount();
      render(<PreviewPanel item={createConvertedImage()} />);
      hover(getFrames()[0]);
      expect(isHintVisible()).toBe(false);
    });

    it("이미 스크롤로 확대해 봤으면 띄우지 않아야 한다", () => {
      render(<PreviewPanel item={createConvertedImage()} />);
      fireEvent.wheel(getFrames()[0], { deltaY: -100 });

      hover(getFrames()[0]);
      expect(isHintVisible()).toBe(false);
    });

    it("이미지를 끌고 있는 동안에는 띄우지 않아야 한다", () => {
      render(<PreviewPanel item={createConvertedImage()} />);

      hover(getFrames()[0], { ...mouse, buttons: 1 });
      expect(isHintVisible()).toBe(false);
    });

    it.each([
      ["스크롤하면", (frame: HTMLElement) => fireEvent.wheel(frame, { deltaY: -100 })],
      ["끌기 시작하면", (frame: HTMLElement) => fireEvent.pointerDown(frame, mouse)],
      ["영역을 벗어나면", leavePreview],
    ])("%s 안내를 바로 숨겨야 한다", (_label, interact) => {
      render(<PreviewPanel item={createConvertedImage()} />);
      hover(getFrames()[0]);
      expect(isHintVisible()).toBe(true);

      interact(getFrames()[0]);
      expect(isHintVisible()).toBe(false);
    });

    it("스크롤로 확대할 수 없는 곳에서는 안내하지 않아야 한다", () => {
      const { rerender } = render(<PreviewPanel item={{ ...createConvertedImage(), result: undefined }} />);
      hover(screen.getByText("변환하면 결과가 여기에 표시됩니다."));
      expect(isHintVisible()).toBe(false);

      rerender(<PreviewPanel item={createConvertedImage()} />);
      hover(getFrames()[0], { pointerType: "touch" });
      expect(isHintVisible()).toBe(false);

      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(max-width: 767px)" }));
      hover(getFrames()[0]);
      expect(isHintVisible()).toBe(false);
    });
  });

  it("다른 파일을 골라도 결과 이미지를 새로 만들지 않아 깜빡이지 않아야 한다", () => {
    const item = createConvertedImage();
    const { rerender } = render(<PreviewPanel item={item} />);
    const [, resultFrame] = screen.getAllByTestId("media-preview-frame");
    const resultImage = resultFrame.querySelector("img");

    rerender(<PreviewPanel item={{ ...item, id: "other", result: { ...item.result!, objectUrl: "blob:other" } }} />);

    expect(resultFrame).toBeInTheDocument();
    expect(resultFrame.querySelector("img")).toBe(resultImage);
    expect(resultImage).toHaveAttribute("src", "blob:other");
    expect(screen.getByTestId("preview-pane-result").querySelector("[class*='animate-']")).toBeNull();
  });

  it("이미지를 직접 스크롤해도 원본과 결과가 같은 곳을 보여야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);
    const [original, result] = screen.getAllByTestId("media-preview-frame");
    const size = { clientHeight: 200, clientWidth: 400, scrollHeight: 400, scrollWidth: 800 };

    setScrollState(original, { ...size, scrollLeft: 120, scrollTop: 40 });
    setScrollState(result, { ...size, scrollLeft: 0, scrollTop: 0 });
    fireEvent.scroll(original);

    expect([result.scrollLeft, result.scrollTop]).toEqual([120, 40]);
  });

  it("확대해서 옮겨 둔 채 변환이 끝나면 결과도 원본과 같은 곳을 보여야 한다", () => {
    const item = createConvertedImage();
    const { rerender } = render(<PreviewPanel item={{ ...item, result: undefined }} />);
    const [original] = screen.getAllByTestId("media-preview-frame");

    setScrollState(original, { clientHeight: 200, clientWidth: 400, scrollHeight: 400, scrollLeft: 120, scrollTop: 40, scrollWidth: 800 });
    rerender(<PreviewPanel item={item} />);
    const [, result] = screen.getAllByTestId("media-preview-frame");

    expect([result.scrollLeft, result.scrollTop]).toEqual([120, 40]);
  });

  it("변환이 끝나면 결과 용량 옆에 얼마나 줄었는지 보여야 한다", () => {
    const item = createConvertedImage();
    const { rerender } = render(<PreviewPanel item={{ ...item, result: undefined }} />);
    const getSizeRow = () => screen.getByRole("row", { name: /^용량/ });

    expect(getSizeRow()).not.toHaveTextContent(/감소|증가/);

    rerender(<PreviewPanel item={item} />);
    expect(within(getSizeRow()).getByText("75.0% 감소")).toBeInTheDocument();
  });

  it("파일이 없으면 무엇을 해야 하는지 안내해야 한다", () => {
    render(<PreviewPanel />);

    expect(screen.getByTestId("empty-preview-panel")).toHaveTextContent("파일을 추가하면 원본과 결과를 나란히 비교합니다.");
  });

  it("바꿀 수 없는 설정이면 형식과 품질을 글자로만 보여야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} settings={{ format: "MP4", quality: "CRF 26", note: "기본 품질 설명" }} />);
    const summary = screen.getByTestId("settings-summary");

    expect(within(summary).getAllByRole("term").map((term) => term.textContent)).toEqual(["형식", "품질"]);
    expect(within(summary).getAllByRole("definition").map((value) => value.textContent)).toEqual(["MP4", "CRF 26"]);
    expect(screen.getByText("기본 품질 설명")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "형식별 추천 품질 보기" })).not.toBeInTheDocument();
  });

  it("형식을 고르면 바로 변환 설정에 반영해야 한다", () => {
    const { onChange } = renderWithImageOptions();

    fireEvent.change(screen.getByLabelText("변환 형식"), { target: { value: "avif" } });

    expect(onChange).toHaveBeenCalledWith({ outputFormat: "avif" });
    expect(screen.getByRole("button", { name: "형식별 추천 품질 보기" })).toBeInTheDocument();
  });

  it("품질을 입력하면 바로 반영하고 1~100을 벗어난 값은 안으로 맞춰야 한다", () => {
    const { onChange } = renderWithImageOptions();
    const input = screen.getByLabelText("변환 품질");

    fireEvent.change(input, { target: { value: "65" } });
    expect(onChange).toHaveBeenLastCalledWith({ quality: 65 });

    fireEvent.change(input, { target: { value: "150" } });
    expect(onChange).toHaveBeenLastCalledWith({ quality: 100 });

    fireEvent.change(input, { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith({ quality: 1 });
  });

  it("품질을 지운 채 벗어나면 설정을 바꾸지 않고 원래 값을 되돌려야 한다", () => {
    const { onChange } = renderWithImageOptions();
    const input = screen.getByLabelText("변환 품질");

    fireEvent.change(input, { target: { value: "" } });
    expect(input).toHaveValue(null);

    fireEvent.blur(input);
    expect(input).toHaveValue(80);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("품질 값이 쓰이지 않는 설정이면 품질을 입력할 수 없어야 한다", () => {
    renderWithImageOptions({ outputFormat: "png" });

    expect(screen.queryByLabelText("변환 품질")).not.toBeInTheDocument();
    expect(screen.getByTestId("settings-summary")).toHaveTextContent("무손실");
  });

  it("결과가 있을 때만 그 파일을 바로 내려받을 수 있어야 한다", () => {
    const onDownload = vi.fn();
    const item = createConvertedImage();
    const { rerender } = render(<PreviewPanel item={item} onDownload={onDownload} />);

    fireEvent.click(screen.getByRole("button", { name: "결과 다운로드" }));
    expect(onDownload).toHaveBeenCalledWith(item.id);

    rerender(<PreviewPanel item={{ ...item, result: undefined }} onDownload={onDownload} />);
    expect(screen.queryByRole("button", { name: "결과 다운로드" })).not.toBeInTheDocument();
  });

  it("변환 중에는 결과 자리에 진행률을 보여야 한다", () => {
    const item = { ...createConvertedImage(), status: "processing" as const, progress: 42, result: undefined };
    render(<PreviewPanel item={item} />);

    expect(within(screen.getByTestId("preview-pane-result")).getByText("42%")).toBeInTheDocument();
  });

  it("데스크톱에서는 원본과 결과를 나란히 두고 좁은 화면에서는 위아래로 쌓아야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    expect(screen.getByTestId("preview-panes")).toHaveClass("grid", "xl:grid-cols-2");
    expect(screen.getByTestId("preview-panes")).not.toHaveClass("grid-cols-2");
    screen.getAllByTestId("media-preview-frame").forEach((frame) => expect(frame).toHaveClass("overflow-auto"));
  });
});

function firePointerMove(element: HTMLElement, init: { clientX: number; clientY: number }) {
  fireEvent(
    element,
    new MouseEvent("pointermove", {
      bubbles: true,
      cancelable: true,
      clientX: init.clientX,
      clientY: init.clientY,
    }),
  );
}

function firePointerDown(element: HTMLElement, init: { clientX: number; clientY: number }) {
  fireEvent(
    element,
    new MouseEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      clientX: init.clientX,
      clientY: init.clientY,
    }),
  );
}

function setScrollState(
  element: HTMLElement,
  values: {
    clientHeight: number;
    clientWidth: number;
    scrollHeight: number;
    scrollLeft: number;
    scrollTop: number;
    scrollWidth: number;
  },
) {
  Object.defineProperties(element, {
    clientHeight: { configurable: true, value: values.clientHeight },
    clientWidth: { configurable: true, value: values.clientWidth },
    scrollHeight: { configurable: true, value: values.scrollHeight },
    scrollLeft: { configurable: true, value: values.scrollLeft, writable: true },
    scrollTop: { configurable: true, value: values.scrollTop, writable: true },
    scrollWidth: { configurable: true, value: values.scrollWidth },
  });
}

function renderWithImageOptions(overrides: Partial<ImageProcessOptions> = {}) {
  const imageOptions = { ...DEFAULT_IMAGE_OPTIONS, ...overrides };
  const onChange = vi.fn();

  render(
    <PreviewPanel
      imageOptions={imageOptions}
      item={createConvertedImage()}
      settings={getImageSettingsSummary(imageOptions)}
      onImageOptionsChange={onChange}
    />,
  );

  return { onChange };
}

function createConvertedImage() {
  return {
    id: "image",
    file: new File(["x"], "sample.png", { type: "image/png" }),
    type: "image",
    name: "sample.png",
    size: 4096,
    mimeType: "image/png",
    objectUrl: "blob:sample",
    metadata: {
      width: 640,
      height: 480,
      format: "png",
      hasAlpha: true,
    },
    status: "completed",
    progress: 100,
    result: {
      blob: new Blob(["x"], { type: "image/webp" }),
      objectUrl: "blob:result",
      outputName: "sample-320x240.webp",
      size: 1024,
      mimeType: "image/webp",
      width: 320,
      height: 240,
      savedBytes: 0,
    },
    warnings: [],
  } as UploadedMedia;
}

describe("PreviewPanel - 키보드 배율 단축키", () => {
  it("-, + 키를 누르면 배율이 10%p씩 움직여야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.keyDown(window, { key: "+" });
    expect(zoomInput).toHaveValue("110");

    fireEvent.keyDown(window, { key: "-" });
    fireEvent.keyDown(window, { key: "-" });
    expect(zoomInput).toHaveValue("90");
  });

  it("한글 입력 상태처럼 key 값이 달라도 키 위치로 동작해야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    // 입력기가 켜져 있으면 key로 "+" 대신 "Process"가 오기도 합니다.
    fireEvent.keyDown(window, { code: "Equal", key: "Process" });
    expect(zoomInput).toHaveValue("110");

    fireEvent.keyDown(window, { code: "Minus", key: "Process" });
    expect(zoomInput).toHaveValue("100");

    fireEvent.keyDown(window, { code: "NumpadAdd", key: "Process" });
    expect(zoomInput).toHaveValue("110");
  });

  it("Shift와 함께 누르면 100%p씩 움직여야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.keyDown(window, { code: "Equal", key: "+", shiftKey: true });
    expect(zoomInput).toHaveValue("200");

    fireEvent.keyDown(window, { code: "Minus", key: "_", shiftKey: true });
    expect(zoomInput).toHaveValue("100");

    // Shift 없이는 그대로 미세 조정이어야 한다.
    fireEvent.keyDown(window, { code: "Equal", key: "=" });
    expect(zoomInput).toHaveValue("110");
  });

  it("Shift 조정도 허용 범위를 넘지 않아야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.keyDown(window, { code: "Minus", key: "_", shiftKey: true });

    expect(zoomInput).toHaveValue("50");
  });

  it("단축키로 바뀐 배율이 원본과 결과 이미지에 모두 적용돼야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    fireEvent.keyDown(window, { code: "Equal", key: "+" });

    const previews = screen.getAllByAltText("sample.png");

    expect(previews).toHaveLength(2);
    previews.forEach((preview) => expect(preview).toHaveStyle({ width: "110%", height: "110%" }));
  });

  it("배율 입력 칸에서 누른 -, + 는 배율을 바꾸지 않아야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.keyDown(zoomInput, { code: "Equal", key: "+" });

    expect(zoomInput).toHaveValue("100");
  });

  it("Ctrl·⌘ 조합은 브라우저 확대라 가로채지 않아야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    const zoomInput = screen.getByLabelText("확대 비율");

    fireEvent.keyDown(window, { code: "Equal", ctrlKey: true, key: "+" });
    fireEvent.keyDown(window, { code: "Minus", key: "-", metaKey: true });

    expect(zoomInput).toHaveValue("100");
  });

  it("미리보기가 비어 있으면 단축키가 동작하지 않아야 한다", () => {
    render(<PreviewPanel />);

    fireEvent.keyDown(window, { key: "+" });

    expect(screen.queryByLabelText("확대 비율")).not.toBeInTheDocument();
  });
});

describe("PreviewPanel - 변환 경고", () => {
  it("결과에 경고가 있으면 화면에 표시해야 한다", () => {
    const item = createConvertedImage();
    item.result = {
      ...item.result!,
      warnings: [{ code: "target_size_unreachable", message: "품질 40까지 낮춰도 목표 용량에 도달하지 못했습니다." }],
    };

    render(<PreviewPanel item={item} />);

    const warning = screen.getByText(/목표 용량에 도달하지 못했습니다/);
    const table = screen.getByRole("table", { name: "원본과 결과 파일 정보" });

    // 표 아래에 두면 화면 밖으로 밀리거나 표를 가리므로, 이미지와 표 사이에 둡니다.
    expect(warning.compareDocumentPosition(table)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("경고가 없으면 경고 영역을 그리지 않아야 한다", () => {
    render(<PreviewPanel item={createConvertedImage()} />);

    expect(screen.queryByText(/목표 용량에 도달하지 못했습니다/)).not.toBeInTheDocument();
  });
});
