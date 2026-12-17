/* ============================================================
   화면 연결 스모크 테스트 (검증 전용)
   dom_shim.js 로 만든 가짜 document 위에서 assets/app.js 를 실행한 뒤,
   실제로 화면 값이 채워지는지 확인합니다.
   실행: python3 tests/run_dom_test.py
   ============================================================ */
(function () {
  'use strict';

  var OUT = [];
  var passed = 0;
  var failed = 0;

  function log(s) { OUT.push(s); }
  function $(id) { return document.getElementById(id); }
  function txt(id) {
    var el = $(id);
    return el ? String(el.textContent) : '(요소 없음: ' + id + ')';
  }
  function numText(id) {
    return Number(String(txt(id)).replace(/[^0-9.-]/g, ''));
  }
  function ok(cond, label, extra) {
    if (cond) {
      passed += 1;
      log('  ✓ ' + label + (extra ? ' → ' + extra : ''));
    } else {
      failed += 1;
      log('  ✗ ' + label + (extra ? ' → ' + extra : ''));
    }
  }
  function eq(actual, expected, label) {
    ok(String(actual) === String(expected), label, actual + ' (기대 ' + expected + ')');
  }

  log('');
  log('[1] 초기 렌더링 (9급 1호봉 · 근무연수 3년 · 부양가족 0)');
  eq(txt('r-row-bong'), '2,133,000', '본봉');
  eq(txt('r-row-position'), '175,000', '직급보조비');
  eq(txt('r-row-meal'), '160,000', '정액급식비');
  eq(txt('r-row-longevity'), '30,000', '정근수당 가산금');
  eq(txt('r-gross'), '2,498,000', '세전 월 총액');
  eq(txt('r-net'), '2,160,722', '실수령액');
  eq(txt('r-row-net'), '2,160,722', '표의 실수령액');
  eq(txt('r-annual-gross'), '33,388,800', '세전 연봉 추정');
  ok(numText('r-deduction') > 0, '공제 합계가 채워짐', txt('r-deduction'));
  ok($('row-jeonggeun').hidden === true, '정근수당 행은 기본 숨김');
  ok($('overtime-warn').hidden === true, '초과근무 경고 기본 숨김');

  log('');
  log('[2] 호봉 목록');
  eq($('f-hop').children.length, 30, '9급 호봉 옵션 수');
  ok(String($('f-hop').children[0].textContent).indexOf('2,133,000') > -1, '1호봉 옵션에 금액 표시',
    $('f-hop').children[0].textContent);

  log('');
  log('[3] 계급 변경 → 7급');
  $('f-grade').value = '7';
  __fire($('f-grade'), 'change');
  eq($('f-hop').children.length, 30, '7급 호봉 옵션 수');
  eq(txt('r-row-bong'), '2,317,100', '7급 1호봉 본봉');
  eq(txt('r-row-position'), '180,000', '7급 직급보조비');
  ok(numText('r-net') > 2000000, '실수령액 재계산', txt('r-net'));

  log('');
  log('[4] 직접 입력 모드');
  $('f-custom').checked = true;
  __fire($('f-custom'), 'change');
  eq($('f-custom-salary').disabled, false, '직접 입력칸 활성화');
  eq($('f-hop').disabled, true, '호봉 선택 비활성화');
  eq($('f-custom-salary').value, '2317100', '현재 봉급이 자동 입력됨');
  $('f-custom-salary').value = '3000000';
  __fire($('f-custom-salary'), 'input');
  eq(txt('r-row-bong'), '3,000,000', '직접 입력값 반영');
  $('f-custom').checked = false;
  __fire($('f-custom'), 'change');
  eq($('r-row-bong').textContent, '2,317,100', '직접 입력 해제 시 봉급표 복귀');

  log('');
  log('[5] 초과근무 57시간 상한 경고');
  $('f-overtime').value = '80';
  __fire($('f-overtime'), 'input');
  eq($('overtime-warn').hidden, false, '80시간 입력 시 경고 표시');
  ok(numText('r-row-overtime') === 704970, '57시간까지만 반영', txt('r-row-overtime'));
  $('f-overtime').value = '10';
  __fire($('f-overtime'), 'input');
  eq($('overtime-warn').hidden, true, '10시간 입력 시 경고 숨김');
  eq(txt('r-row-overtime'), '123,680', '10시간 × 12,368원');

  log('');
  log('[6] 부양가족·배우자');
  $('f-dependents').value = '3';
  $('f-spouse').checked = true;
  __fire($('f-spouse'), 'change');
  eq(txt('r-row-family'), '170,000', '가족수당(배우자+자녀2)');
  var withFamily = numText('r-net');
  $('f-spouse').checked = false;
  __fire($('f-spouse'), 'change');
  ok(numText('r-net') !== withFamily, '배우자 여부가 결과에 반영됨');

  log('');
  log('[7] 정근수당·명절휴가비 포함');
  $('f-jeonggeun').checked = true;
  $('f-holiday').checked = true;
  __fire($('f-jeonggeun'), 'change');
  eq($('row-jeonggeun').hidden, false, '정근수당 행 표시');
  eq($('row-holiday').hidden, false, '명절휴가비 행 표시');
  eq(txt('r-row-jeonggeun'), String(Math.round(2317100 * 0.2)).replace(/\B(?=(\d{3})+(?!\d))/g, ','), '정수당 = 본봉 20%');
  eq(txt('r-row-holiday'), String(Math.round(2317100 * 0.6)).replace(/\B(?=(\d{3})+(?!\d))/g, ','), '명절휴가비 = 본봉 60%');

  log('');
  log('[8] 탭 전환 (replaceState 가 막히는 file:// 상황에서도)');
  eq($('panel-leave').hidden, true, '연가 탭 초기 숨김');
  __fire($('tab-leave'), 'click');
  eq($('panel-salary').hidden, true, '봉급 패널 숨김');
  eq($('panel-leave').hidden, false, '연가 패널 표시');
  eq($('tab-leave').getAttribute('aria-selected'), 'true', '탭 선택 상태');
  __fire($('tab-travel'), 'click');
  eq($('panel-travel').hidden, false, '출장 패널 표시');
  __fire($('tab-salary'), 'click');
  eq($('panel-salary').hidden, false, '봉급 패널 복귀');

  log('');
  log('[9] 연가보상비 기본값 (2,542,700원 · 21일 중 8일/14일 사용)');
  eq(txt('l-daily'), '72,891', '1일 단가');
  eq(txt('l-total'), '510,237', '연간 합계');
  eq(txt('l-total-days'), '7일', '보상일수');
  eq(txt('l-remain-june'), '13일', '6월 잔여');
  eq(txt('l-june-amount'), '364,455원', '6월분');
  eq(txt('l-yearend-amount'), '145,782원', '연말 정산분');
  eq(txt('l-june-badge'), '6월분 지급 대상', '지급 대상 배지');

  log('');
  log('[10] 탭1 봉급 불러오기 버튼');
  __fire($('l-sync'), 'click');
  eq($('l-salary').value, '2317100', '탭1 본봉(7급 1호봉)이 들어옴');

  log('');
  log('[11] 연가 차감일수 → 6월분 미지급');
  $('l-salary').value = '2542700';
  $('l-used-june').value = '15';
  __fire($('l-used-june'), 'input');
  eq(txt('l-june-badge'), '6월분 지급 대상 아님', '잔여 6일 → 미지급');
  eq(txt('l-june-amount'), '0원', '6월분 0원');

  log('');
  log('[12] 출장 여비 — 관내 기본 (4시간 / 일반)');
  eq(txt('t-local-total'), '20,000', '관내 4시간 이상');
  $('t-hours').value = '3';
  __fire($('t-hours'), 'input');
  eq(txt('t-local-total'), '10,000', '관내 4시간 미만');
  __setRadio('t-vehicle', 'official');
  eq(txt('t-local-total'), '0', '공용차량 + 4시간 미만 → 0원');
  __setRadio('t-vehicle', 'dedicated');
  $('t-hours').value = '6';
  __fire($('t-hours'), 'input');
  eq(txt('t-local-total'), '0', '전용차량 배정자 → 미지급');

  log('');
  log('[13] 출장 여비 — 관외 (2일 1박 광역시)');
  __setRadio('t-mode', 'out');
  eq($('t-out-fields').hidden, false, '관외 입력 표시');
  eq($('t-breakdown-out').hidden, false, '관외 내역 표시');
  eq($('t-breakdown-local').hidden, true, '관내 내역 숨김');
  eq(txt('t-out-total'), '180,000', '합계');
  eq(txt('t-out-allowance'), '50,000원', '일비');
  eq(txt('t-out-meal'), '50,000원', '식비');
  eq(txt('t-out-lodging'), '80,000원', '숙박비');

  log('');
  log('[14] 관외 — 서울 2박 + 공용차량');
  $('t-region').value = 'seoul';
  __fire($('t-region'), 'change');
  $('t-nights').value = '2';
  __fire($('t-nights'), 'input');
  eq(txt('t-out-lodging'), '200,000원', '서울 10만 × 2박');
  $('t-official').checked = true;
  __fire($('t-official'), 'change');
  eq(txt('t-out-allowance'), '25,000원', '공용차량 시 일비 1/2');
  eq(txt('t-out-total'), '275,000', '합계(25,000 + 50,000 + 200,000)');
  eq(txt('t-out-total-2'), '275,000원', '결과 카드 합계');
  ok(txt('t-out-extra') === '60,000', '상한 초과 추가 지급 한도(10만 × 30% × 2박)', txt('t-out-extra'));

  log('');
  log('[15] 초기화 후 새 입력 항목 (대우공무원·연가보상·특수수당·기타공제)');
  __fire($('f-reset'), 'click');
  eq(txt('r-row-bong'), '2,133,000', '초기화 → 9급 1호봉');
  eq(txt('r-net'), '2,160,722', '초기화 후 실수령액');
  eq($('row-daewoo').hidden, true, '대우공무원수당 행 기본 숨김');
  eq($('row-leave').hidden, true, '연가보상비 행 기본 숨김');
  eq($('row-special').hidden, true, '특수수당 행 기본 숨김');
  eq($('row-other-group').hidden, true, '기타공제 묶음 기본 숨김');
  eq($('f-sample-status').hidden, true, '샘플 안내 기본 숨김');

  $('f-daewoo').checked = true;
  __fire($('f-daewoo'), 'change');
  eq($('row-daewoo').hidden, false, '대우공무원수당 행 표시');
  eq(txt('r-row-daewoo'), '87,450', '2,133,000 × 4.1% (10원 절사)');

  $('f-leave-days').value = '4';
  __fire($('f-leave-days'), 'input');
  eq($('row-leave').hidden, false, '연가보상비 행 표시');
  eq(txt('r-row-leave'), '244,580', '2,133,000 × 86% ÷ 30 × 4일');
  eq(txt('r-gross'), '2,830,030', '보수계');

  $('f-special').value = '30000';
  __fire($('f-special'), 'input');
  eq($('row-special').hidden, false, '특수수당 행 표시');
  eq(txt('r-row-special'), '30,000', '특수직무수당 반영');

  var net100 = numText('r-net');
  __setRadio('f-taxrate', '80');
  eq(txt('r-slip-taxrate'), '80%', '세금적용률 표시');
  ok(numText('r-net') > net100, '80% 적용 시 실수령액 증가', txt('r-net'));

  $('f-sangjo').value = '8000';
  __fire($('f-sangjo'), 'input');
  $('f-gongje-hwan').value = '16230';
  __fire($('f-gongje-hwan'), 'input');
  $('f-gongje-chul').value = '50000';
  __fire($('f-gongje-chul'), 'input');
  eq($('row-other-group').hidden, false, '기타공제 묶음 표시');
  eq(txt('r-row-sangjo'), '8,000', '상조회비');
  eq(txt('r-row-gongje-hwan'), '16,230', '공제회 상환금');
  eq(txt('r-row-gongje-chul'), '50,000', '공제회 출자금');
  eq(txt('r-row-other'), '74,230', '기타공제계');

  log('');
  log('[16] 실제 명세서 샘플 불러오기 버튼 (7급 9호봉 · 2026년 12월)');
  __fire($('f-sample'), 'click');
  eq($('f-sample-status').hidden, false, '샘플 안내 표시');
  eq($('f-grade').value, '7', '계급 7급');
  eq($('f-hop').value, '9', '호봉 9호봉');
  eq($('f-years').value, '10', '근무연수 10년');
  eq($('f-dependents').value, '1', '부양가족 1명');
  eq($('f-spouse').checked, true, '배우자 포함');
  eq($('f-overtime').value, '16', '초과근무 16시간');
  eq($('f-daewoo').checked, true, '대우공무원 체크');
  eq($('f-leave-days').value, '4', '연가보상 4일');
  eq($('f-special').value, '30000', '특수수당 30,000원');
  eq(txt('r-slip-grade'), '7급 9호봉', '명세서 직급·호봉');
  eq(txt('r-slip-taxrate'), '80%', '명세서 세금적용률');
  eq(txt('r-row-bong'), '3,027,100', '봉급');
  eq(txt('r-row-overtime'), '197,880', '시간외수당');
  eq(txt('r-row-family'), '40,000', '가족수당(부양자)');
  eq(txt('r-row-longevity'), '60,000', '정근수당가산금');
  eq(txt('r-row-daewoo'), '124,110', '대우공무원수당');
  eq(txt('r-row-position'), '180,000', '직급보조비');
  eq(txt('r-row-meal'), '160,000', '정액급식비');
  eq(txt('r-row-leave'), '347,100', '연가보상비');
  eq(txt('r-row-special'), '30,000', '특수직무수당');
  eq(txt('r-row-paytotal'), '4,166,190', '보수계');
  eq(txt('r-row-tax'), '181,570', '소득세');
  eq(txt('r-row-local'), '18,150', '지방소득세');
  eq(txt('r-row-pension'), '400,150', '일반기여금');
  eq(txt('r-row-health'), '144,020', '건강보험료');
  eq(txt('r-row-ltc'), '18,920', '장기요양보험료');
  eq(txt('r-row-general'), '762,810', '일반공제계');
  eq(txt('r-row-other'), '74,230', '기타공제계');
  eq(txt('r-row-dedtotal'), '837,040', '공제계');
  eq(txt('r-row-net'), '3,329,150', '실수령액(명세서)');
  eq(txt('r-net'), '3,329,150', '실수령액(카드)');
  eq(txt('r-gross'), '4,166,190', '보수계(카드)');

  log('');
  log(failed === 0
    ? '✅ 화면 연결 스모크 테스트 ' + passed + '개 통과'
    : '❌ 실패 ' + failed + '개 / 통과 ' + passed + '개');

  globalThis.__DOM_TEST = { passed: passed, failed: failed, output: OUT.join('\n') };
})();
