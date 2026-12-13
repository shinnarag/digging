/* 디깅 곡 분석 시트 자동 갱신 (구글 시트 > 확장 프로그램 > Apps Script 에 붙여 넣기)
   1시간마다 지난번 이후에 새로 분석된 곡만 받아 '곡 분석' 탭 맨 아래에 시간 순으로 쌓아요 (오래된 곡이 위, 새 곡이 아래).
   곡이 많아져도 매번 받는 양은 새 곡만큼이라 빨라요. 처음 한 번만 전체를 받아요.
   처음 한 번 setup 을 실행하고 권한을 허용하면 그다음부터는 손대지 않아도 돼요.
   처음부터 다시 받고 싶으면 reloadAll 을 실행하세요.
   키나 비밀번호는 쓰지 않아요. 읽기 전용 공개 주소만 받아 옵니다. */
const CSV_URL = 'https://digging-api.shinnarag.workers.dev/analyses.csv';
const TAB = '곡 분석';
const LAST = 'lastAnalysisMs';

function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'refresh').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('refresh').timeBased().everyHours(1).create();
  reloadAll();
}

function reloadAll() {
  PropertiesService.getDocumentProperties().deleteProperty(LAST);
  refresh();
}

function refresh() {
  const props = PropertiesService.getDocumentProperties();
  const since = Number(props.getProperty(LAST) || 0);
  const res = UrlFetchApp.fetch(CSV_URL + (since ? '?since=' + since : '?t=' + Date.now()), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return;   /* 서버가 잠시 안 되면 이전 표를 그대로 둠 */
  const rows = Utilities.parseCsv(res.getContentText('UTF-8'));
  if (!rows.length) return;
  const w = rows[0].length;
  const data = rows.map(r => r.slice(0, w).concat(Array(Math.max(0, w - r.length)).fill('')));
  const last = Number(res.getHeaders()['X-Last'] || res.getHeaders()['x-last'] || 0);
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(TAB) || ss.insertSheet(TAB);
  let body = data.slice(1).reverse();   /* 서버는 최신순으로 주므로 뒤집어 시간 순으로 */

  if (!since || !last) {
    /* 처음 (또는 서버가 아직 새 방식이 아닐 때): 전체를 새로 씀 */
    sh.clearContents();
    sh.getRange(1, 1, 1, w).setNumberFormat('@').setValues([data[0]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else {
    /* 새 곡만: 이미 있는 곡(유튜브 주소로 확인)은 빼고 맨 아래에 덧붙임 */
    const n = sh.getLastRow();
    const have = new Set(n > 1 ? sh.getRange(2, w, n - 1, 1).getValues().map(r => String(r[0])) : []);
    body = body.filter(r => !have.has(r[w - 1]));
  }
  if (body.length) {
    const at = Math.max(sh.getLastRow(), 1) + 1;
    sh.getRange(at, 1, body.length, w).setNumberFormat('@').setValues(body);
    const dates = body.map(r => [r[0] ? new Date(r[0].replace(' ', 'T') + ':00+09:00') : '']);
    sh.getRange(at, 1, body.length, 1).setNumberFormat('yyyy-mm-dd hh:mm').setValues(dates);
  }
  if (last) props.setProperty(LAST, String(last));
}
