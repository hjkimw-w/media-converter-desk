export const SESSION_STORAGE_KEY = "media-convert-board:session";

/**
 * 되살릴 파일이 있으면 첫 화면을 그리기 전에 표시해 둡니다. 이 표시가 있는 동안
 * `restoring:` 스타일이 빈 화면 안내 대신 목록이 들어올 자리를 잡아, 새로고침해도 패널이 움직이지 않습니다.
 */
export const RESTORE_INIT_SCRIPT = `(function(){try{if(sessionStorage.getItem(${JSON.stringify(SESSION_STORAGE_KEY)}))document.documentElement.setAttribute("data-restoring","")}catch(e){}})()`;
