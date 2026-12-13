/* 디깅 곡 분석 시트 자동 갱신 (구글 시트 > 확장 프로그램 > Apps Script 에 붙여 넣기)
   IMPORTDATA는 구글이 언제 다시 받아 올지 정하지 않아 몇 시간씩 늦을 수 있어요.
   이 스크립트는 15분마다 분석 서버의 표를 직접 받아 '곡 분석' 탭에 그대로 씁니다.
   처음 한 번 setup 을 실행하고 권한을 허용하면 그다음부터는 손대지 않아도 돼요.
   키나 비밀번호는 쓰지 않아요. 읽기 전용 공개 주소만 받아 옵니다. */
const CSV_URL = 'https://digging-api.shinnarag.workers.dev/analyses.csv';
const TAB = '곡 분석';

function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'refresh').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('refresh').timeBased().everyMinutes(15).create();
  refresh();
}

function refresh() {
  const res = UrlFetchApp.fetch(CSV_URL + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return;   /* 서버가 잠시 안 되면 이전 표를 그대로 둠 */
  const rows = Utilities.parseCsv(res.getContentText('UTF-8'));
  if (!rows.length) return;
  const w = rows[0].length, data = rows.map(r => r.slice(0, w).concat(Array(Math.max(0, w - r.length)).fill('')));
  const sh = SpreadsheetApp.getActive().getSheetByName(TAB) || SpreadsheetApp.getActive().insertSheet(TAB);
  sh.clearContents();
  /* 글자 그대로 씀. 날짜만 날짜로 바꿔 정렬과 필터가 되게 함 */
  sh.getRange(1, 1, data.length, w).setNumberFormat('@').setValues(data);
  if (data.length > 1) {
    const dates = data.slice(1).map(r => [r[0] ? new Date(r[0].replace(' ', 'T') + ':00+09:00') : '']);
    sh.getRange(2, 1, dates.length, 1).setNumberFormat('yyyy-mm-dd hh:mm').setValues(dates);
  }
  sh.getRange(1, 1, 1, w).setFontWeight('bold');
  sh.setFrozenRows(1);
}
