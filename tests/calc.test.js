/* ============================================================
   2026 공무원 계산기 — 계산 검증 스크립트
   실행 (Node):    node tests/calc.test.js
   실행 (Python):  python3 tests/run_tests.py
   외부 패키지 없이 돌아갑니다.
   ============================================================ */
(function () {
  'use strict';

  var GM = (typeof require === 'function' && typeof module !== 'undefined')
    ? require('../assets/app.js')
    : globalThis.GM;

  var OUT = [];
  var passed = 0;

  function log(line) {
    OUT.push(line);
    if (typeof console !== 'undefined' && console.log) console.log(line);
  }

  function fail(message) {
    var err = new Error(message);
    throw err;
  }

  function show(v) {
    if (Array.isArray(v)) return JSON.stringify(v);
    if (v === null) return 'null';
    return String(v);
  }

  function check(label, actual, expected) {
    var ok = (actual === expected);
    if (!ok) {
      fail(label + ': 기대값 ' + show(expected) + ', 실제값 ' + show(actual));
    }
    passed += 1;
    log('  ✓ ' + label + ' → ' + show(actual));
  }

  if (!GM) fail('assets/app.js 를 불러오지 못했습니다.');

  log('');
  log('[1] 2026년 봉급표 (공무원보수규정 별표 3)');
  check('7급 1호봉', GM.getSalary('7', 1), 2317100);
  check('9급 1호봉', GM.getSalary('9', 1), 2133000);
  check('8급 1호봉', GM.getSalary('8', 1), 2162100);
  check('6급 1호봉', GM.getSalary('6', 1), 2389500);
  check('5급 1호봉', GM.getSalary('5', 1), 2896400);
  check('9급 2호봉', GM.getSalary('9', 2), 2147600);
  check('9급 3호봉', GM.getSalary('9', 3), 2168000);
  check('9급 4호봉', GM.getSalary('9', 4), 2194000);
  check('9급 5호봉', GM.getSalary('9', 5), 2226100);
  check('9급 10호봉', GM.getSalary('9', 10), 2542700);
  check('7급 10호봉', GM.getSalary('7', 10), 3133300);
  check('5급 10호봉(시간외 기준호봉)', GM.getSalary('5', 10), 4066800);
  check('9급 최고호봉 수', GM.maxHopbong('9'), 30);
  check('6급 최고호봉 수', GM.maxHopbong('6'), 32);

  log('');
  log('[2] 수당 기준값');
  check('정액급식비', GM.RATES.mealAllowance, 160000);
  check('정근수당 지급률 1년', GM.jeonggeunRate(1), 0.1);
  check('정근수당 지급률 3년', GM.jeonggeunRate(3), 0.2);
  check('정근수당 지급률 7년', GM.jeonggeunRate(7), 0.35);
  check('정근수당 지급률 12년', GM.jeonggeunRate(12), 0.5);
  check('정근수당 가산금 3년', GM.longevityBonus(3), 30000);
  check('정근수당 가산금 6년', GM.longevityBonus(6), 50000);
  check('정근수당 가산금 12년', GM.longevityBonus(12), 60000);
  check('정근수당 가산금 21년', GM.longevityBonus(21), 110000);
  check('정근수당 가산금 30년', GM.longevityBonus(30), 130000);
  check('가족수당(배우자+자녀2)', GM.familyAllowance(3, true), 40000 + 50000 + 80000);
  check('가족수당(자녀3, 배우자 없음)', GM.familyAllowance(3, false), 50000 + 80000 + 120000);
  check('가족수당 상한 4명', GM.familyAllowance(6, true), 40000 + 50000 + 80000 + 120000);

  log('');
  log('[3] 시간외근무수당 1시간 단가 (기준호봉 × 55%[8·9급 60%] ÷ 209 × 150%)');
  check('9급 단가', GM.overtimeUnit('9'), 10949);
  check('8급 단가', GM.overtimeUnit('8'), 12113);
  check('7급 단가', GM.overtimeUnit('7'), 12368);
  check('6급 단가', GM.overtimeUnit('6'), 13692);
  check('5급 단가', GM.overtimeUnit('5'), 16053);

  log('');
  log('[4] 연가보상비');
  var leave1 = GM.calcLeaveCompensation({
    monthlySalary: 2542700, grantedDays: 21, usedByJune: 8, usedByYearEnd: 14, deductionDays: 0
  });
  check('1일 단가 (2,542,700 × 86% ÷ 30)', leave1.dailyRate, 72891);
  check('6월 30일 잔여일수', leave1.remainJune, 13);
  check('6월분 지급 대상(잔여 10일 이상)', leave1.juneEligible, true);
  check('6월분 지급일수', leave1.juneDays, 5);
  check('6월분 지급액(5일)', leave1.juneAmount, 364455);
  check('연말 잔여일수', leave1.remainEnd, 7);
  check('연말 정산일수', leave1.yearEndDays, 2);
  check('연말 정산액', leave1.yearEndAmount, 145782);
  check('연간 총액', leave1.totalAmount, 510237);

  var leave2 = GM.calcLeaveCompensation({
    monthlySalary: 2542700, grantedDays: 30, usedByJune: 2, usedByYearEnd: 2, deductionDays: 0
  });
  check('보상일수 20일 상한', leave2.compensateDays, 20);
  check('상한 초과 표시', leave2.capped, true);
  check('상한 적용 총액', leave2.totalAmount, 72891 * 20);

  var leave3 = GM.calcLeaveCompensation({
    monthlySalary: 2542700, grantedDays: 21, usedByJune: 15, usedByYearEnd: 14, deductionDays: 0
  });
  check('6월 잔여 6일 → 6월분 미지급', leave3.juneEligible, false);
  check('6월분 지급액 0원', leave3.juneAmount, 0);
  check('연말 일괄 정산액', leave3.yearEndAmount, 72891 * 7);

  log('');
  log('[5] 국내 출장 여비 — 관내');
  check('4시간 이상 / 일반', GM.calcLocalTravel({ hours: 4, vehicle: 'none' }).amount, 20000);
  check('4시간 미만 / 일반', GM.calcLocalTravel({ hours: 3, vehicle: 'none' }).amount, 10000);
  check('4시간 이상 / 공용차량(1만원 감액)', GM.calcLocalTravel({ hours: 5, vehicle: 'official' }).amount, 10000);
  check('4시간 미만 / 공용차량(감액 후 0원)', GM.calcLocalTravel({ hours: 2, vehicle: 'official' }).amount, 0);
  check('전용차량 배정자', GM.calcLocalTravel({ hours: 6, vehicle: 'dedicated' }).amount, 0);

  log('');
  log('[6] 국내 출장 여비 — 관외');
  var trip = GM.calcOutOfTownTravel({ days: 2, nights: 1, region: 'metro', officialVehicle: false });
  check('일비(2일 × 25,000)', trip.allowanceTotal, 50000);
  check('식비(2일 × 25,000)', trip.mealTotal, 50000);
  check('숙박비(광역시 80,000 × 1박)', trip.lodgingTotal, 80000);
  check('합계', trip.total, 180000);

  var trip2 = GM.calcOutOfTownTravel({ days: 2, nights: 1, region: 'seoul', officialVehicle: true });
  check('공용차량 이용 시 일비 1/2', trip2.allowanceTotal, 25000);
  check('서울 숙박비 상한', trip2.lodgingCap, 100000);
  check('합계(공용차량)', trip2.total, 25000 + 50000 + 100000);

  log('');
  log('[7] 실수령액 구조 (9급 1호봉, 부양가족 0, 초과근무 0)');
  var pay = GM.calcPaycheck({
    grade: '9', hopbong: 1, years: 3, dependents: 0, spouse: false, overtimeHours: 0
  });
  check('본봉', pay.baseSalary, 2133000);
  check('직급보조비(9급)', pay.positionAllowance, 175000);
  check('정액급식비', pay.mealAllowance, 160000);
  check('세전 월 총액 = 과세 + 급식비', pay.grossMonth, pay.taxableMonth + 160000);
  check('연금 기여금 9%', pay.pension, Math.round(pay.taxableMonth * 0.09));
  check('건강보험 3.595%', pay.health, Math.floor(pay.taxableMonth * 0.03595));
  check('장기요양 13.14% (10원 미만 절사)', pay.ltc, Math.floor(pay.health * 0.1314 / 10) * 10);
  check('지방소득세 = 소득세 10% (10원 미만 절사)', pay.localTax, Math.floor(pay.incomeTax * 0.1 / 10) * 10);
  check('공제 합계', pay.deductionTotal, pay.pension + pay.health + pay.ltc + pay.incomeTax + pay.localTax);
  check('실수령액 = 세전 − 공제', pay.netMonth, pay.grossMonth - pay.deductionTotal);
  check('연봉(세전) > 월급 × 12', pay.annual.gross > pay.grossMonth * 12, true);
  check('연 실수령 < 연봉(세전)', pay.annual.net < pay.annual.gross, true);
  log('  · 9급 1호봉 세전 ' + pay.grossMonth.toLocaleString() + '원 / 실수령 ' + pay.netMonth.toLocaleString() + '원');
  log('  · 세전 연봉 ' + pay.annual.gross.toLocaleString() + '원 / 연 실수령 ' + pay.annual.net.toLocaleString() + '원');

  log('');
  log('[8] 정근수당·명절휴가비 포함월');
  var payJan = GM.calcPaycheck({
    grade: '9', hopbong: 1, years: 3, dependents: 0, spouse: false, overtimeHours: 0,
    includeJeonggeun: true, includeHoliday: true
  });
  check('정근수당 = 본봉 × 20%(3년)', payJan.jeonggeun, Math.round(2133000 * 0.2));
  check('명절휴가비 = 본봉 × 60%', payJan.holidayPay, Math.round(2133000 * 0.6));
  check('세전 월 총액에 반영', payJan.grossMonth,
    payJan.taxableBase + payJan.jeonggeun + payJan.holidayPay + 160000);

  log('');
  log('[9] 초과근무 57시간 상한');
  var payOt = GM.calcPaycheck({
    grade: '9', hopbong: 1, years: 3, dependents: 0, spouse: false, overtimeHours: 80
  });
  check('입력 80시간 → 57시간 제한', payOt.overtimeHours, 57);
  check('초과근무수당 = 단가 × 57 (10원 미만 절사)', payOt.overtime, 624090);

  log('');
  log('[10] 직접 입력 모드');
  var payCustom = GM.calcPaycheck({
    grade: '7', hopbong: 1, years: 5, dependents: 1, spouse: true, overtimeHours: 10, customSalary: 3000000
  });
  check('직접 입력한 월봉급액 사용', payCustom.baseSalary, 3000000);

  log('');
  log('[11] 10원 미만 절사 · 세금적용률');
  check('floorTo10(197,888)', GM.floorTo10(197888), 197880);
  check('floorTo10(124,111)', GM.floorTo10(124111), 124110);
  check('floorTo10(347,107)', GM.floorTo10(347107), 347100);
  check('floorTo10(음수 아닌 0)', GM.floorTo10(0), 0);
  check('세금적용률 80% 허용', GM.normalizeTaxRate(80), 80);
  check('세금적용률 "120" 허용', GM.normalizeTaxRate('120'), 120);
  check('그 밖의 값은 100%', GM.normalizeTaxRate(90), 100);
  check('세금적용률 기본값 100%', GM.calcPaycheck({ grade: '7', hopbong: 9 }).taxRate, 100);

  log('');
  log('[12] 새 입력 항목 (대우공무원·특수직무·연가보상·기타공제)');
  var realBase = { grade: '7', hopbong: 9, years: 10, dependents: 1, spouse: true, overtimeHours: 16 };
  var autoPay = GM.calcPaycheck(realBase);
  check('시간외 16시간 → 197,880 (절사)', autoPay.overtime, 197880);

  function withRate(rate) {
    var o = {};
    for (var k in realBase) {
      if (Object.prototype.hasOwnProperty.call(realBase, k)) o[k] = realBase[k];
    }
    o.taxRate = rate;
    return GM.calcPaycheck(o);
  }
  var p100 = withRate(100);
  var p80 = withRate(80);
  var p120 = withRate(120);
  check('80% < 100% 소득세', p80.incomeTax < p100.incomeTax, true);
  check('120% > 100% 소득세', p120.incomeTax > p100.incomeTax, true);
  check('80%와 120%의 소득세 비(약 2/3)', p80.incomeTax * 3 < p120.incomeTax * 2 + 2, true);

  var daePay = GM.calcPaycheck({
    grade: '7', hopbong: 9, years: 10, dependents: 1, spouse: true,
    overtimeHours: 16, isDaewoo: true
  });
  check('대우공무원수당 = 3,027,100 × 4.1% (절사)', daePay.daewooAllowance, 124110);
  check('대우공무원 없으면 0원', GM.calcPaycheck({ grade: '7', hopbong: 9 }).daewooAllowance, 0);
  check('대우공무원수당이 보수계에 더해짐', daePay.payTotal - autoPay.payTotal, 124110);
  check('대우공무원수당은 과세 대상', daePay.taxableMonth - autoPay.taxableMonth, 124110);

  var noSpecial = GM.calcPaycheck({ grade: '7', hopbong: 9 });
  var specPay = GM.calcPaycheck({ grade: '7', hopbong: 9, specialAllowance: 30000 });
  check('특수직무수당 30,000원 반영', specPay.payTotal - noSpecial.payTotal, 30000);

  var leaveDay1 = GM.calcPaycheck({ grade: '7', hopbong: 9, leaveDaysInPay: 1 });
  check('연가보상비 1일 (10원 절사)', leaveDay1.leavePay, 86770);
  check('연가보상비 4일 = 347,100원',
    GM.calcPaycheck({ grade: '7', hopbong: 9, leaveDaysInPay: 4 }).leavePay, 347100);
  check('연가보상일수 상한 20일',
    GM.calcPaycheck({ grade: '7', hopbong: 9, leaveDaysInPay: 30 }).leaveDaysInPay, 20);

  var od = GM.calcPaycheck({
    grade: '7', hopbong: 9,
    otherDeductionParts: { sangjoFee: 8000, gongjeRepay: 16230, gongjeInvest: 50000 }
  });
  check('기타공제 합산 74,230원', od.otherDeductions, 74230);
  check('기타공제는 공제계에 더해짐', od.deductionTotal - noSpecial.deductionTotal, 74230);
  check('기타공제 합계 직접 입력', GM.calcPaycheck({ grade: '7', hopbong: 9, otherDeductions: 50000 }).otherDeductions, 50000);
  check('기타공제 없으면 일반공제계 = 공제계',
    noSpecial.generalDeduction, noSpecial.deductionTotal);

  var pBase = GM.calcPaycheck({ grade: '7', hopbong: 9, pensionBase: 4446110, healthBase: 4006120 });
  check('기준소득월액 입력 시 일반기여금', pBase.pension, 400150);
  check('건강보험 보수월액 입력 시 건강보험료', pBase.health, 144020);
  check('장기요양보험료 = 건보 × 13.14% (절사)', pBase.ltc, 18920);

  log('');
  log('[13] 실제 보수지급명세서 샘플 (2026년 12월 · 7급 9호봉 · 세금적용률 80%)');
  var real = GM.calcPaycheck(GM.SAMPLE_PRESETS['7-9-real']);
  check('봉급 (7급 9호봉)', real.baseSalary, 3027100);
  check('시간외수당 (12,368 × 16)', real.overtime, 197880);
  check('가족수당(부양자 배우자 1인)', real.familyAllowance, 40000);
  check('정근수당가산금 (10~15년)', real.longevityBonus, 60000);
  check('대우공무원수당 (4.1%)', real.daewooAllowance, 124110);
  check('직급보조비 (7급)', real.positionAllowance, 180000);
  check('정액급식비', real.mealAllowance, 160000);
  check('연가보상비 (4일)', real.leavePay, 347100);
  check('특수직무(민원업무)수당', real.specialAllowance, 30000);
  check('보수계', real.payTotal, 4166190);
  check('소득세 (명세서 값)', real.incomeTax, 181570);
  check('지방소득세', real.localTax, 18150);
  check('일반기여금', real.pension, 400150);
  check('건강보험료', real.health, 144020);
  check('장기요양보험료', real.ltc, 18920);
  check('일반공제계', real.generalDeduction, 762810);
  check('기타공제계', real.otherDeductions, 74230);
  check('공제계', real.deductionTotal, 837040);
  check('실수령액', real.netMonth, 3329150);
  check('보수계 = 지급 항목 합',
    real.baseSalary + real.overtime + real.familyAllowance + real.longevityBonus
      + real.daewooAllowance + real.positionAllowance + real.mealAllowance
      + real.leavePay + real.specialAllowance, 4166190);
  check('공제계 = 일반공제계 + 기타공제계',
    real.generalDeduction + real.otherDeductions, 837040);
  check('세금적용률 80%', real.taxRate, 80);

  log('');
  log('✅ 전체 ' + passed + '개 검증 통과');

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { passed: passed };
  }
  globalThis.__GM_TEST = { passed: passed, output: OUT.join('\n') };
})();
