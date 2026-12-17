/* ============================================================
   2026 공무원 계산기 — 계산 엔진 + 화면 연결
   외부 라이브러리 없음. 모든 계산은 브라우저 안에서만 이루어지며
   서버로 전송되는 값은 없습니다.

   기준 자료
   - 봉급: 공무원보수규정 [별표 3] (개정 2026. 1. 2.)
   - 수당: 공무원수당 등에 관한 규정 (2026. 1. 2. 개정 반영)
   - 여비: 공무원 여비 규정 [별표 2] 및 제18조
   - 사회보험: 2026년 건강보험료율 7.19%, 장기요양보험료율 0.9448%
   - 공무원연금 기여금: 기준소득월액의 9%
   - 대우공무원수당: 월봉급액의 4.1%
   - 원천징수 세금적용률: 80% / 100% / 120% 중 선택
   - 원 단위 미만 절사: 시간외근무수당·대우공무원수당·연가보상비·
     지방소득세·장기요양보험료는 10원 미만을 절사합니다(명세서 표기 기준).

   ※ 화면의 '실제 명세서 샘플'(2026년 12월·행정주사보 09호봉)은
     실제 보수지급명세서의 항목과 금액을 그대로 옮겨 검증한 값입니다.
   ============================================================ */

(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.GM = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', api._boot);
    } else {
      api._boot();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ------------------------------------------------------------
     1. 2026년 봉급표 (공무원보수규정 별표 3, 월지급액)
     ------------------------------------------------------------ */
  var PAY_TABLE_2026 = {
    '9': [2133000, 2147600, 2168000, 2194000, 2226100, 2264600, 2309900, 2367500, 2456700, 2542700,
          2624400, 2705900, 2783900, 2859800, 2932300, 3002300, 3070800, 3134500, 3197300, 3257000,
          3313400, 3367600, 3419200, 3468800, 3516000, 3558700, 3595600, 3631000, 3665100, 3698400],
    '8': [2162100, 2195700, 2233800, 2276600, 2331700, 2412900, 2519600, 2622400, 2720300, 2813000,
          2902700, 2990300, 3074500, 3155100, 3232400, 3307100, 3376800, 3444300, 3509300, 3571100,
          3630200, 3686900, 3740800, 3792900, 3842300, 3890300, 3930200, 3968700, 4005100, 4040300],
    '7': [2317100, 2367900, 2423800, 2485200, 2567100, 2682600, 2798700, 2915800, 3027100, 3133300,
          3233400, 3331900, 3425300, 3514500, 3599900, 3680600, 3758100, 3832100, 3902000, 3968400,
          4031800, 4091600, 4149600, 4204500, 4256500, 4306500, 4348700, 4388000, 4426100, 4462400],
    '6': [2389500, 2500700, 2615200, 2732400, 2853100, 2977100, 3101500, 3226200, 3351300, 3468700,
          3580000, 3689600, 3792700, 3890000, 3983600, 4071300, 4154900, 4234100, 4309100, 4379600,
          4447600, 4511500, 4571300, 4628500, 4682800, 4734100, 4782800, 4823700, 4861900, 4899800,
          4934800, 4967800],
    '5': [2896400, 3013400, 3135000, 3261300, 3390900, 3523000, 3657300, 3793200, 3929600, 4066800,
          4195300, 4319000, 4436400, 4545900, 4649400, 4746800, 4838400, 4924800, 5006300, 5082700,
          5154500, 5222000, 5285600, 5345200, 5401500, 5454500, 5498400, 5540700, 5579500, 5617200]
  };

  var GRADE_LABEL = { '9': '9급', '8': '8급', '7': '7급', '6': '6급', '5': '5급' };

  /* 2026년 수당 기준값 */
  var RATES = {
    mealAllowance: 160000,          // 정액급식비 (비과세, 2026.1.2 개정 14만→16만)
    holidayPayRate: 0.6,            // 명절휴가비 = 월봉급액의 60% (설·추석 각 1회)
    pensionRate: 0.09,              // 공무원연금 기여금 9%
    healthRate: 0.03595,            // 건강보험 본인부담 7.19% ÷ 2
    ltcRate: 0.1314,                // 장기요양보험료 = 건강보험료 × 13.14%
    localTaxRate: 0.1,              // 지방소득세 = 소득세의 10%
    overtimeMonthCap: 57,           // 시간외근무수당 인정 상한(월 57시간)
    leaveDailyRate: 0.86,           // 연가보상비 1일 단가 = 월봉급액 × 86% ÷ 30
    leaveDailyDivisor: 30,
    leaveCompMaxDays: 20,           // 연가보상일수 상한
    daewooRate: 0.041,              // 대우공무원수당 = 월봉급액의 4.1%
    travelPerDay: 25000,            // 국내 여비 일비·식비 각 1일 25,000원
    localTravelLong: 20000,         // 근무지 내 출장 4시간 이상
    localTravelShort: 10000         // 근무지 내 출장 4시간 미만
  };

  var POSITION_ALLOWANCE = { '9': 175000, '8': 175000, '7': 180000, '6': 185000, '5': 250000 };

  /* 원천징수 세금적용률 (소득세법 시행령 제194조 — 80%·100%·120% 중 선택) */
  var TAX_RATE_OPTIONS = [80, 100, 120];

  /* 숙박비 실비 상한 (공무원 여비 규정 별표 2 제2호) */
  var LODGING_CAP = { seoul: 100000, metro: 80000, other: 70000 };
  var LODGING_LABEL = { seoul: '서울특별시', metro: '광역시·세종', other: '그 밖의 지역' };

  /* ------------------------------------------------------------
     2. 봉급·수당 계산
     ------------------------------------------------------------ */

  /* 10원 미만 절사 — 급여명세서의 원 단위 표기 방식 */
  function floorTo10(n) {
    var v = Number(n);
    if (!isFinite(v)) return 0;
    return Math.floor(v / 10) * 10;
  }

  /* 세금적용률은 80·100·120만 허용하고, 그 밖의 값은 100으로 처리 */
  function normalizeTaxRate(v) {
    var n = Math.round(Number(v) || 0);
    return TAX_RATE_OPTIONS.indexOf(n) >= 0 ? n : 100;
  }

  function getSalary(grade, hop) {
    var table = PAY_TABLE_2026[String(grade)];
    if (!table) return 0;
    var i = Math.min(Math.max(1, Math.round(hop)), table.length) - 1;
    return table[i];
  }

  function maxHopbong(grade) {
    var table = PAY_TABLE_2026[String(grade)];
    return table ? table.length : 0;
  }

  /* 정근수당 지급률 (별표 2, 근무연수 기준) */
  function jeonggeunRate(years) {
    var y = Math.max(0, Number(years) || 0);
    if (y < 2) return 0.10;
    if (y < 5) return 0.20;
    if (y < 6) return 0.25;
    if (y < 7) return 0.30;
    if (y < 8) return 0.35;
    if (y < 9) return 0.40;
    if (y < 10) return 0.45;
    return 0.50;
  }

  /* 정근수당 가산금 (매월, 별표 2 '전 공무원'란) */
  function longevityBonus(years) {
    var y = Math.max(0, Number(years) || 0);
    if (y < 5) return 30000;
    if (y < 10) return 50000;
    if (y < 15) return 60000;
    if (y < 20) return 80000;
    if (y < 25) return 110000;
    return 130000;
  }

  /* 가족수당: 부양가족 4명 이내. 배우자 4만 원, 자녀 첫째 5만·둘째 8만·셋째 이후 12만 원 */
  function familyAllowance(dependents, hasSpouse) {
    var total = Math.min(4, Math.max(0, Math.round(Number(dependents) || 0)));
    var spouse = !!hasSpouse && total > 0 ? 1 : 0;
    var children = Math.max(0, total - spouse);
    var amount = spouse ? 40000 : 0;
    for (var i = 0; i < children; i++) {
      if (i === 0) amount += 50000;
      else if (i === 1) amount += 80000;
      else amount += 120000;
    }
    return amount;
  }

  /* 시간외근무수당 1시간 단가
     기준호봉(해당 계급 10호봉) × 55%(8·9급 60%) ÷ 209 × 150% */
  function overtimeUnit(grade) {
    var base = getSalary(grade, 10);
    var cutRate = (String(grade) === '8' || String(grade) === '9') ? 0.60 : 0.55;
    return Math.round(base * cutRate / 209 * 1.5);
  }

  /* ------------------------------------------------------------
     3. 소득세 간이 추정 (국세청 간이세액표를 단순화한 근사식)
     ------------------------------------------------------------ */
  function earnedIncomeDeduction(gross) {
    if (gross <= 5000000) return gross * 0.7;
    if (gross <= 15000000) return 3500000 + (gross - 5000000) * 0.4;
    if (gross <= 45000000) return 7500000 + (gross - 15000000) * 0.15;
    if (gross <= 100000000) return 12000000 + (gross - 45000000) * 0.05;
    return Math.min(20000000, 14750000 + (gross - 100000000) * 0.02);
  }

  var TAX_BRACKETS = [
    { limit: 14000000, rate: 0.06, progressive: 0 },
    { limit: 50000000, rate: 0.15, progressive: 1260000 },
    { limit: 88000000, rate: 0.24, progressive: 5760000 },
    { limit: 150000000, rate: 0.35, progressive: 15440000 },
    { limit: 300000000, rate: 0.38, progressive: 19940000 },
    { limit: 500000000, rate: 0.40, progressive: 25940000 },
    { limit: 1000000000, rate: 0.42, progressive: 35940000 },
    { limit: Infinity, rate: 0.45, progressive: 65940000 }
  ];

  function bracketTax(base) {
    if (base <= 0) return 0;
    for (var i = 0; i < TAX_BRACKETS.length; i++) {
      var b = TAX_BRACKETS[i];
      if (base <= b.limit) return base * b.rate - b.progressive;
    }
    return 0;
  }

  function earnedIncomeTaxCredit(tax, gross) {
    if (tax <= 0) return 0;
    var raw = tax <= 1300000 ? tax * 0.55 : 1300000 * 0.55 + (tax - 1300000) * 0.30;
    var limit;
    if (gross <= 33000000) limit = 740000;
    else if (gross <= 70000000) limit = 660000;
    else if (gross <= 120000000) limit = 500000;
    else limit = 200000;
    return Math.min(raw, limit);
  }

  function annualIncomeTax(grossTaxable, dependents, annualPension) {
    if (!(grossTaxable > 0)) return 0;
    var incomeAmount = Math.max(0, grossTaxable - earnedIncomeDeduction(grossTaxable));
    var personalDeduction = 1500000 * (1 + Math.max(0, Math.round(dependents || 0)));
    var taxBase = Math.max(0, incomeAmount - personalDeduction - Math.max(0, annualPension || 0));
    var tax = bracketTax(taxBase);
    tax -= earnedIncomeTaxCredit(tax, grossTaxable);
    tax -= Math.min(70000, Math.max(0, tax)); // 표준세액공제(연 7만 원)
    return Math.max(0, Math.round(tax));
  }

  function monthlyIncomeTax(monthlyTaxable, dependents, monthlyPension) {
    var annual = annualIncomeTax(monthlyTaxable * 12, dependents, monthlyPension * 12);
    return Math.round(annual / 12);
  }

  /* ------------------------------------------------------------
     4. 탭1 — 이번 달 예상 실수령액
     ------------------------------------------------------------ */
  function calcPaycheck(input) {
    var opt = input || {};
    var grade = String(opt.grade || '9');
    var hop = Math.round(opt.hopbong || 1);
    var years = Math.max(0, Number(opt.years) || 0);
    var dependents = Math.min(4, Math.max(0, Math.round(opt.dependents || 0)));
    var spouse = !!opt.spouse;

    var customSalary = Math.max(0, Math.round(opt.customSalary || 0));
    var baseSalary = customSalary > 0 ? customSalary : getSalary(grade, hop);

    /* 대우공무원수당 — 월봉급액의 4.1% (10원 미만 절사) */
    var isDaewoo = !!opt.isDaewoo;
    var daewooAllowance = isDaewoo ? floorTo10(baseSalary * RATES.daewooRate) : 0;

    /* 특수직무·민원업무수당 등 직접 입력 수당 (원 단위) */
    var specialAllowance = Math.max(0, Math.round(Number(opt.specialAllowance) || 0));

    /* 급여에 함께 지급되는 연가보상비 (0~20일) */
    var leaveDaysInPay = Math.min(RATES.leaveCompMaxDays,
      Math.max(0, Math.round(Number(opt.leaveDaysInPay) || 0)));
    var leavePay = leaveDaysInPay > 0
      ? floorTo10(baseSalary * RATES.leaveDailyRate / RATES.leaveDailyDivisor * leaveDaysInPay)
      : 0;

    /* 원천징수 세금적용률 · 기준소득월액·보수월액·소득세 (선택 입력) */
    var taxRate = normalizeTaxRate(opt.taxRate);
    var pensionBase = Math.max(0, Math.round(Number(opt.pensionBase) || 0));
    var healthBase = Math.max(0, Math.round(Number(opt.healthBase) || 0));
    var incomeTaxOverride = Math.max(0, Math.round(Number(opt.incomeTaxOverride) || 0));

    var meal = RATES.mealAllowance;
    var position = POSITION_ALLOWANCE[grade] || 175000;
    var longevity = longevityBonus(years);
    var family = familyAllowance(dependents, spouse);

    var unit = overtimeUnit(grade);
    var hours = Math.min(RATES.overtimeMonthCap, Math.max(0, Number(opt.overtimeHours) || 0));
    var overtime = floorTo10(unit * hours);

    var jeonggeun = Math.round(baseSalary * jeonggeunRate(years));
    var holiday = Math.round(baseSalary * RATES.holidayPayRate);

    var includeJeonggeun = !!opt.includeJeonggeun;
    var includeHoliday = !!opt.includeHoliday;

    /* 과세 대상 월 보수 (정액급식비는 비과세) */
    var taxableBase = baseSalary + position + longevity + family + overtime
      + daewooAllowance + specialAllowance;
    var lumpSum = (includeJeonggeun ? jeonggeun : 0) + (includeHoliday ? holiday : 0);
    var taxableMonth = taxableBase + lumpSum + leavePay;

    /* 보수계(지급 합계) */
    var payTotal = taxableMonth + meal;
    var grossMonth = payTotal;

    /* 연간 추정 (정근수당·명절휴가비는 1년에 2회씩 포함) */
    var annualTaxable = taxableBase * 12 + jeonggeun * 2 + holiday * 2;
    var annualGross = annualTaxable + meal * 12;
    var annualPension = Math.round(annualTaxable * RATES.pensionRate);
    var annualHealth = Math.floor(taxableBase * RATES.healthRate) * 12;
    var annualLtc = Math.floor(Math.floor(taxableBase * RATES.healthRate) * RATES.ltcRate) * 12;
    var annualTax = annualIncomeTax(annualTaxable, dependents, annualPension);
    var annualLocal = Math.round(annualTax * RATES.localTaxRate);
    var annualNet = annualGross - annualPension - annualHealth - annualLtc - annualTax - annualLocal;

    /* 일반기여금 — 기준소득월액을 넣으면 그 값을, 없으면 과세 월보수로 근사 */
    var pension = pensionBase > 0
      ? Math.round(pensionBase * RATES.pensionRate)
      : Math.round(taxableMonth * RATES.pensionRate);
    /* 건강보험료 — 보수월액을 넣으면 그 값을, 없으면 과세 월보수로 근사 */
    var health = healthBase > 0
      ? Math.floor(healthBase * RATES.healthRate)
      : Math.floor(taxableMonth * RATES.healthRate);
    var ltc = floorTo10(health * RATES.ltcRate);

    /* 소득세 : 평달은 과세 월보수 기준 간이 추정,
       정근수당·명절휴가비가 포함된 달은 그 금액만큼 한계세율로 더한다.
       명세서에 찍힌 소득세를 직접 넣으면 그 값을 그대로 쓴다. */
    var incomeTax;
    if (incomeTaxOverride > 0) {
      incomeTax = incomeTaxOverride;
    } else {
      incomeTax = monthlyIncomeTax(taxableBase + leavePay, dependents,
        Math.round((taxableBase + leavePay) * RATES.pensionRate));
      if (lumpSum > 0) {
        var restGross = Math.max(0, annualTaxable - lumpSum);
        var restTax = annualIncomeTax(restGross, dependents,
          Math.round(restGross * RATES.pensionRate));
        incomeTax += Math.max(0, annualTax - restTax);
      }
      incomeTax = Math.round(incomeTax * taxRate / 100);
    }
    var localTax = floorTo10(incomeTax * RATES.localTaxRate);

    /* 기타공제 — 상조회비·공제회 상환금·공제회 출자금 등을 합산 */
    var parts = opt.otherDeductionParts || {};
    var otherParts = {
      sangjoFee: Math.max(0, Math.round(Number(parts.sangjoFee) || 0)),
      gongjeRepay: Math.max(0, Math.round(Number(parts.gongjeRepay) || 0)),
      gongjeInvest: Math.max(0, Math.round(Number(parts.gongjeInvest) || 0)),
      sundry: Math.max(0, Math.round(Number(parts.sundry) || 0))
    };
    var partsSum = otherParts.sangjoFee + otherParts.gongjeRepay
      + otherParts.gongjeInvest + otherParts.sundry;
    var otherDeductions = partsSum > 0
      ? partsSum
      : Math.max(0, Math.round(Number(opt.otherDeductions) || 0));

    var generalDeduction = pension + health + ltc + incomeTax + localTax;
    var deductionTotal = generalDeduction + otherDeductions;
    var netMonth = payTotal - deductionTotal;

    return {
      grade: grade,
      gradeLabel: GRADE_LABEL[grade] || grade + '급',
      hopbong: hop,
      baseSalary: baseSalary,
      mealAllowance: meal,
      positionAllowance: position,
      longevityBonus: longevity,
      familyAllowance: family,
      isDaewoo: isDaewoo,
      daewooAllowance: daewooAllowance,
      specialAllowance: specialAllowance,
      leaveDaysInPay: leaveDaysInPay,
      leavePay: leavePay,
      taxRate: taxRate,
      taxOverridden: incomeTaxOverride > 0,
      otherDeductions: otherDeductions,
      otherDeductionParts: otherParts,
      generalDeduction: generalDeduction,
      payTotal: payTotal,
      pensionBase: pensionBase,
      healthBase: healthBase,
      overtimeUnit: unit,
      overtimeHours: hours,
      overtime: overtime,
      jeonggeunRate: jeonggeunRate(years),
      jeonggeun: jeonggeun,
      holidayPay: holiday,
      lumpSum: lumpSum,
      includeJeonggeun: includeJeonggeun,
      includeHoliday: includeHoliday,
      taxableBase: taxableBase,
      taxableMonth: taxableMonth,
      grossMonth: grossMonth,
      pension: pension,
      health: health,
      ltc: ltc,
      incomeTax: incomeTax,
      localTax: localTax,
      deductionTotal: deductionTotal,
      netMonth: netMonth,
      annual: {
        taxable: annualTaxable,
        gross: annualGross,
        net: annualNet,
        jeonggeun: jeonggeun * 2,
        holiday: holiday * 2,
        pension: annualPension,
        health: annualHealth,
        ltc: annualLtc,
        incomeTax: annualTax,
        localTax: annualLocal
      }
    };
  }

  /* ------------------------------------------------------------
     5. 탭2 — 연가보상비
     ------------------------------------------------------------ */
  function calcLeaveCompensation(input) {
    var opt = input || {};
    var salary = Math.max(0, Math.round(opt.monthlySalary || 0));
    var dailyRate = Math.round(salary * RATES.leaveDailyRate / RATES.leaveDailyDivisor);

    var granted = Math.max(0, Number(opt.grantedDays) || 0);
    var usedJune = Math.max(0, Number(opt.usedByJune) || 0);
    var usedEnd = Math.max(0, Number(opt.usedByYearEnd) || 0);
    var deduction = Math.max(0, Number(opt.deductionDays) || 0);

    var remainJune = Math.max(0, granted - usedJune - deduction);
    var remainEnd = Math.max(0, granted - usedEnd - deduction);

    var compDays = Math.min(remainEnd, RATES.leaveCompMaxDays);
    var juneEligible = remainJune >= 10;
    var juneDays = juneEligible ? Math.min(5, compDays) : 0;
    var juneAmount = dailyRate * juneDays;
    var yearEndDays = Math.max(0, compDays - juneDays);
    var yearEndAmount = Math.max(0, dailyRate * compDays - juneAmount);

    return {
      monthlySalary: salary,
      dailyRate: dailyRate,
      granted: granted,
      remainJune: remainJune,
      remainEnd: remainEnd,
      juneEligible: juneEligible,
      compensateDays: compDays,
      capped: remainEnd > RATES.leaveCompMaxDays,
      juneDays: juneDays,
      juneAmount: juneAmount,
      yearEndDays: yearEndDays,
      yearEndAmount: yearEndAmount,
      totalDays: compDays,
      totalAmount: dailyRate * compDays
    };
  }

  /* ------------------------------------------------------------
     6. 탭3 — 국내 출장 여비
     ------------------------------------------------------------ */
  function calcLocalTravel(input) {
    var opt = input || {};
    var hours = Math.max(0, Number(opt.hours) || 0);
    var vehicle = opt.vehicle || 'none';
    var base = hours >= 4 ? RATES.localTravelLong : RATES.localTravelShort;
    var amount = base;
    if (vehicle === 'dedicated') amount = 0;
    else if (vehicle === 'official') amount = Math.max(0, base - 10000);
    return {
      hours: hours,
      baseAmount: base,
      vehicle: vehicle,
      amount: amount,
      longTrip: hours >= 4
    };
  }

  function calcOutOfTownTravel(input) {
    var opt = input || {};
    var days = Math.max(0, Math.round(Number(opt.days) || 0));
    var nights = Math.max(0, Math.round(Number(opt.nights) || 0));
    var region = LODGING_CAP[opt.region] !== undefined ? opt.region : 'other';
    var officialVehicle = !!opt.officialVehicle;

    var dailyAllowance = officialVehicle ? RATES.travelPerDay / 2 : RATES.travelPerDay;
    var allowanceTotal = Math.round(dailyAllowance * days);
    var mealTotal = RATES.travelPerDay * days;
    var lodgingCap = LODGING_CAP[region];
    var lodgingTotal = lodgingCap * nights;

    return {
      days: days,
      nights: nights,
      region: region,
      regionLabel: LODGING_LABEL[region],
      officialVehicle: officialVehicle,
      dailyAllowance: dailyAllowance,
      allowanceTotal: allowanceTotal,
      mealTotal: mealTotal,
      lodgingCap: lodgingCap,
      lodgingTotal: lodgingTotal,
      total: allowanceTotal + mealTotal + lodgingTotal,
      extraCap: Math.round(lodgingCap * 0.3) * nights
    };
  }

  /* ------------------------------------------------------------
     6-1. 실제 보수지급명세서 샘플 프리셋

     2026년 12월 보수지급명세서(행정주사보 09호봉 = 7급 9호봉,
     세금적용률 80%)의 항목을 그대로 옮겼습니다.
       보수계 4,166,190원 · 일반공제계 762,810원 · 기타공제계 74,230원
       공제계 837,040원 · 실수령액 3,329,150원
     일반기여금·건강보험료·소득세는 명세서에 찍힌 금액(400,150 / 144,020 /
     181,570)에서 역산한 기준소득월액·보수월액과 세액을 넣어 1원까지 맞춥니다.
     ------------------------------------------------------------ */
  var SAMPLE_PRESETS = {
    '7-9-real': {
      label: '실제 명세서 샘플 (7급 9호봉 · 2026년 12월)',
      period: '2026년 12월',
      note: '2026년 12월 보수지급명세서(행정주사보 09호봉)의 금액을 그대로 넣었습니다. '
        + '보수계 4,166,190원 · 공제계 837,040원 · 실수령액 3,329,150원으로 표시되면 정상입니다.',
      grade: '7',
      hopbong: 9,
      years: 10,
      dependents: 1,
      spouse: true,
      overtimeHours: 16,
      isDaewoo: true,
      specialAllowance: 30000,
      leaveDaysInPay: 4,
      taxRate: 80,
      otherDeductions: 74230,
      otherDeductionParts: { sangjoFee: 8000, gongjeRepay: 16230, gongjeInvest: 50000, sundry: 0 },
      pensionBase: 4446110,
      healthBase: 4006120,
      incomeTaxOverride: 181570,
      includeJeonggeun: false,
      includeHoliday: false
    }
  };

  /* ------------------------------------------------------------
     7. 화면 연결
     ------------------------------------------------------------ */
  function $(id) { return document.getElementById(id); }
  /* 천단위 콤마 — toLocaleString 의 로캘 지원에 기대지 않는 구현 */
  function won(n) {
    var v = Math.round(Number(n) || 0);
    var s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 ? '-' : '') + s;
  }
  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }
  function num(el, fallback) {
    var v = parseFloat(el && el.value);
    return isFinite(v) ? v : (fallback || 0);
  }

  var state = {
    tab: 'salary',
    pay: null,
    leave: null
  };

  function boot() {
    if (!$('gm-app')) return;
    setupTabs();
    setupSalaryForm();
    setupLeaveForm();
    setupTravelForm();
    setText('r-slip-month', periodLabel());
    runPaycheck();
    runLeave();
    runTravel();
  }

  function setupTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function activate(name, focus) {
      tabs.forEach(function (tab) {
        var selected = tab.getAttribute('data-tab') === name;
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        if (selected && focus) tab.focus();
      });
      Array.prototype.forEach.call(document.querySelectorAll('[role="tabpanel"]'), function (panel) {
        panel.hidden = panel.getAttribute('data-panel') !== name;
      });
      state.tab = name;
      /* file:// 로 직접 열면 replaceState 가 막히는 브라우저가 있어 실패해도 넘어간다 */
      try {
        if (history && history.replaceState) history.replaceState(null, '', '#' + name);
      } catch (err) {
        /* 주소만 갱신되지 않음 — 탭 동작에는 영향 없음 */
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activate(tab.getAttribute('data-tab'), false);
      });
      tab.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(tab);
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          activate(next.getAttribute('data-tab'), true);
        }
      });
    });

    var hash = (location.hash || '').replace('#', '');
    var initial = ['salary', 'leave', 'travel'].indexOf(hash) >= 0 ? hash : 'salary';
    activate(initial, false);

    /* 본문 안의 바로가기 링크·상단 메뉴 */
    Array.prototype.forEach.call(document.querySelectorAll('[data-goto]'), function (link) {
      link.addEventListener('click', function (e) {
        var target = link.getAttribute('data-goto');
        if (['salary', 'leave', 'travel'].indexOf(target) < 0) return;
        e.preventDefault();
        activate(target, false);
        var app = $('gm-app');
        if (app) {
          var top = app.getBoundingClientRect().top + window.pageYOffset - 120;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      });
    });

    window.addEventListener('hashchange', function () {
      var name = (location.hash || '').replace('#', '');
      if (['salary', 'leave', 'travel'].indexOf(name) >= 0) activate(name, false);
    });
  }

  /* --- 탭1 폼 --- */
  function fillHopOptions(grade, keep) {
    var select = $('f-hop');
    if (!select) return;
    var max = maxHopbong(grade);
    var current = keep ? Number(select.value) : 1;
    select.innerHTML = '';
    for (var i = 1; i <= max; i++) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = i + '호봉 (' + won(getSalary(grade, i)) + '원)';
      select.appendChild(o);
    }
    select.value = String(Math.min(Math.max(1, current), max));
  }

  function setupSalaryForm() {
    var grade = $('f-grade');
    if (!grade) return;

    fillHopOptions(grade.value, false);

    grade.addEventListener('change', function () {
      fillHopOptions(grade.value, true);
      runPaycheck();
    });

    ['f-hop', 'f-years', 'f-dependents', 'f-overtime', 'f-special', 'f-leave-days',
     'f-sangjo', 'f-gongje-hwan', 'f-gongje-chul', 'f-etc-ded',
     'f-pension-base', 'f-health-base', 'f-tax-override'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', runPaycheck);
      if (el) el.addEventListener('change', runPaycheck);
    });

    ['f-custom', 'f-spouse', 'f-jeonggeun', 'f-holiday', 'f-daewoo'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', function () {
        if (id === 'f-custom') toggleCustomSalary();
        runPaycheck();
      });
    });

    /* 원천징수 세금적용률 (80% · 100% · 120%) */
    Array.prototype.forEach.call(document.querySelectorAll('input[name="f-taxrate"]'), function (el) {
      el.addEventListener('change', runPaycheck);
    });

    /* 실제 명세서 샘플 불러오기 */
    var sample = $('f-sample');
    if (sample) sample.addEventListener('click', function () { applyPreset('7-9-real'); });

    var customInput = $('f-custom-salary');
    if (customInput) customInput.addEventListener('input', runPaycheck);

    /* 기본값: 이번 달이 1월·7월이면 정근수당 포함 */
    var month = new Date().getMonth() + 1;
    var jg = $('f-jeonggeun');
    if (jg && (month === 1 || month === 7)) jg.checked = true;

    toggleCustomSalary();

    var reset = $('f-reset');
    if (reset) reset.addEventListener('click', function () {
      resetSalaryForm();
      runPaycheck();
    });
  }

  function resetSalaryForm() {
    var grade = $('f-grade');
    if (grade) {
      grade.value = '9';
      fillHopOptions('9', false);
    }
    if ($('f-years')) $('f-years').value = '3';
    if ($('f-dependents')) $('f-dependents').value = '0';
    if ($('f-spouse')) $('f-spouse').checked = false;
    if ($('f-overtime')) $('f-overtime').value = '0';
    if ($('f-custom')) $('f-custom').checked = false;
    if ($('f-custom-salary')) $('f-custom-salary').value = '';
    if ($('f-holiday')) $('f-holiday').checked = false;
    if ($('f-jeonggeun')) $('f-jeonggeun').checked = false;
    if ($('f-daewoo')) $('f-daewoo').checked = false;
    if ($('f-special')) $('f-special').value = '0';
    if ($('f-leave-days')) $('f-leave-days').value = '0';
    if ($('f-sangjo')) $('f-sangjo').value = '0';
    if ($('f-gongje-hwan')) $('f-gongje-hwan').value = '0';
    if ($('f-gongje-chul')) $('f-gongje-chul').value = '0';
    if ($('f-etc-ded')) $('f-etc-ded').value = '0';
    if ($('f-pension-base')) $('f-pension-base').value = '';
    if ($('f-health-base')) $('f-health-base').value = '';
    if ($('f-tax-override')) $('f-tax-override').value = '';
    setTaxRate(100);
    toggleCustomSalary();
    setText('r-slip-month', periodLabel());
    showSampleNote(false);
  }

  function toggleCustomSalary() {
    var checked = $('f-custom') && $('f-custom').checked;
    var hop = $('f-hop');
    var customInput = $('f-custom-salary');
    if (hop) hop.disabled = checked;
    if (customInput) {
      customInput.disabled = !checked;
      if (checked && !Number(customInput.value)) {
        customInput.value = String(getSalary($('f-grade').value, Number(hop && hop.value) || 1));
      }
    }
  }

  /* 세금적용률 라디오 (80% · 100% · 120%) */
  function setTaxRate(rate) {
    var target = String(normalizeTaxRate(rate));
    Array.prototype.forEach.call(document.querySelectorAll('input[name="f-taxrate"]'), function (el) {
      el.checked = String(el.value) === target;
    });
  }

  function currentTaxRate() {
    var el = document.querySelector('input[name="f-taxrate"]:checked');
    return el ? normalizeTaxRate(el.value) : 100;
  }

  function showSampleNote(on, text) {
    var box = $('f-sample-status');
    var label = $('f-sample-status-text');
    if (box) box.hidden = !on;
    if (label && text) label.textContent = text;
  }

  /* 명세서 머리말에 쓰는 이번 달 표기 */
  function periodLabel() {
    var now = new Date();
    return now.getFullYear() + '년 ' + (now.getMonth() + 1) + '월';
  }

  /* 실제 명세서 프리셋 적용 — 입력값을 모두 채우고 바로 계산합니다. */
  function applyPreset(key) {
    var preset = SAMPLE_PRESETS[key];
    if (!preset) return;

    var grade = $('f-grade');
    if (grade) {
      grade.value = preset.grade;
      fillHopOptions(preset.grade, false);
    }
    if ($('f-hop')) $('f-hop').value = String(preset.hopbong);
    if ($('f-years')) $('f-years').value = String(preset.years);
    if ($('f-dependents')) $('f-dependents').value = String(preset.dependents);
    if ($('f-spouse')) $('f-spouse').checked = !!preset.spouse;
    if ($('f-overtime')) $('f-overtime').value = String(preset.overtimeHours || 0);
    if ($('f-jeonggeun')) $('f-jeonggeun').checked = !!preset.includeJeonggeun;
    if ($('f-holiday')) $('f-holiday').checked = !!preset.includeHoliday;
    if ($('f-custom')) $('f-custom').checked = false;
    if ($('f-custom-salary')) $('f-custom-salary').value = '';
    if ($('f-daewoo')) $('f-daewoo').checked = !!preset.isDaewoo;
    if ($('f-special')) $('f-special').value = String(preset.specialAllowance || 0);
    if ($('f-leave-days')) $('f-leave-days').value = String(preset.leaveDaysInPay || 0);

    var parts = preset.otherDeductionParts || {};
    if ($('f-sangjo')) $('f-sangjo').value = String(parts.sangjoFee || 0);
    if ($('f-gongje-hwan')) $('f-gongje-hwan').value = String(parts.gongjeRepay || 0);
    if ($('f-gongje-chul')) $('f-gongje-chul').value = String(parts.gongjeInvest || 0);
    if ($('f-etc-ded')) $('f-etc-ded').value = String(parts.sundry || 0);

    if ($('f-pension-base')) {
      $('f-pension-base').value = preset.pensionBase ? String(preset.pensionBase) : '';
    }
    if ($('f-health-base')) {
      $('f-health-base').value = preset.healthBase ? String(preset.healthBase) : '';
    }
    if ($('f-tax-override')) {
      $('f-tax-override').value = preset.incomeTaxOverride ? String(preset.incomeTaxOverride) : '';
    }

    setTaxRate(preset.taxRate);
    toggleCustomSalary();
    setText('r-slip-month', preset.period || periodLabel());
    showSampleNote(true, preset.note);
    runPaycheck();
  }

  function readPayInput() {
    return {
      grade: $('f-grade').value,
      hopbong: num($('f-hop'), 1),
      years: num($('f-years'), 0),
      dependents: num($('f-dependents'), 0),
      spouse: $('f-spouse') && $('f-spouse').checked,
      overtimeHours: num($('f-overtime'), 0),
      customSalary: $('f-custom') && $('f-custom').checked ? num($('f-custom-salary'), 0) : 0,
      includeJeonggeun: $('f-jeonggeun') && $('f-jeonggeun').checked,
      includeHoliday: $('f-holiday') && $('f-holiday').checked,
      isDaewoo: $('f-daewoo') && $('f-daewoo').checked,
      specialAllowance: num($('f-special'), 0),
      leaveDaysInPay: num($('f-leave-days'), 0),
      taxRate: currentTaxRate(),
      otherDeductionParts: {
        sangjoFee: num($('f-sangjo'), 0),
        gongjeRepay: num($('f-gongje-hwan'), 0),
        gongjeInvest: num($('f-gongje-chul'), 0),
        sundry: num($('f-etc-ded'), 0)
      },
      pensionBase: num($('f-pension-base'), 0),
      healthBase: num($('f-health-base'), 0),
      incomeTaxOverride: num($('f-tax-override'), 0)
    };
  }

  function runPaycheck() {
    var grade = $('f-grade');
    if (!grade) return;

    var result = calcPaycheck(readPayInput());
    state.pay = result;

    setText('r-net', won(result.netMonth));
    setText('r-gross', won(result.payTotal));
    setText('r-taxable', won(result.taxableMonth) + '원');
    setText('r-deduction', won(result.deductionTotal));
    setText('r-base', won(result.baseSalary) + '원');
    setText('r-gross-2', won(result.payTotal) + '원');
    setText('r-deduction-2', won(result.deductionTotal) + '원');

    setText('r-slip-grade', result.gradeLabel + ' ' + result.hopbong + '호봉');
    setText('r-slip-taxrate', result.taxRate + '%');

    /* 지급(보수) 내역 */
    setText('r-row-bong', won(result.baseSalary));
    setText('r-row-overtime', won(result.overtime));
    setText('r-row-family', won(result.familyAllowance));
    setText('r-row-longevity', won(result.longevityBonus));
    setText('r-row-daewoo', won(result.daewooAllowance));
    setText('r-row-position', won(result.positionAllowance));
    setText('r-row-meal', won(result.mealAllowance));
    setText('r-row-leave', won(result.leavePay));
    setText('r-row-special', won(result.specialAllowance));
    setText('r-row-jeonggeun', won(result.jeonggeun));
    setText('r-row-holiday', won(result.holidayPay));
    setText('r-row-paytotal', won(result.payTotal));

    /* 일반공제·기타공제 */
    setText('r-row-tax', won(result.incomeTax));
    setText('r-row-local', won(result.localTax));
    setText('r-row-pension', won(result.pension));
    setText('r-row-health', won(result.health));
    setText('r-row-ltc', won(result.ltc));
    setText('r-row-general', won(result.generalDeduction));
    setText('r-row-sangjo', won(result.otherDeductionParts.sangjoFee));
    setText('r-row-gongje-hwan', won(result.otherDeductionParts.gongjeRepay));
    setText('r-row-gongje-chul', won(result.otherDeductionParts.gongjeInvest));
    setText('r-row-etc-ded', won(result.otherDeductionParts.sundry));
    setText('r-row-other', won(result.otherDeductions));
    setText('r-row-dedtotal', won(result.deductionTotal));
    setText('r-row-net', won(result.netMonth));

    setText('r-overtime-note', '시간당 ' + won(result.overtimeUnit) + '원 × ' + result.overtimeHours + '시간');
    setText('r-daewoo-note', '월봉급액 × 4.1%');
    setText('r-leave-note', '월봉급액 × 86% ÷ 30 × ' + result.leaveDaysInPay + '일');
    setText('r-tax-note', result.taxOverridden
      ? '명세서 값 직접 입력'
      : '간이 추정 · 적용률 ' + result.taxRate + '%');
    setText('r-pension-note', result.pensionBase > 0
      ? '기준소득월액 ' + won(result.pensionBase) + '원 × 9%'
      : '과세 월보수 × 9%');
    setText('r-health-note', result.healthBase > 0
      ? '보수월액 ' + won(result.healthBase) + '원 × 3.595%'
      : '과세 월보수 × 3.595%');
    setText('r-jeonggeun-note', '근무연수 ' + (num($('f-years'), 0)) + '년 · 지급률 ' + Math.round(result.jeonggeunRate * 100) + '% · 1·7월 각 1회');

    setText('r-annual-gross', won(result.annual.gross));
    setText('r-annual-net', won(result.annual.net));
    setText('r-annual-jeonggeun', won(result.annual.jeonggeun));
    setText('r-annual-holiday', won(result.annual.holiday));
    setText('r-annual-tax', won(result.annual.incomeTax + result.annual.localTax));

    var jgRow = $('row-jeonggeun');
    if (jgRow) jgRow.hidden = !result.includeJeonggeun;
    var hdRow = $('row-holiday');
    if (hdRow) hdRow.hidden = !result.includeHoliday;
    var daeRow = $('row-daewoo');
    if (daeRow) daeRow.hidden = !result.isDaewoo;
    var leaveRow = $('row-leave');
    if (leaveRow) leaveRow.hidden = result.leaveDaysInPay <= 0;
    var specialRow = $('row-special');
    if (specialRow) specialRow.hidden = result.specialAllowance <= 0;
    var otherGroup = $('row-other-group');
    if (otherGroup) otherGroup.hidden = result.otherDeductions <= 0;

    var overtimeWarn = $('overtime-warn');
    if (overtimeWarn) {
      overtimeWarn.hidden = num($('f-overtime'), 0) <= RATES.overtimeMonthCap;
    }
  }

  /* --- 탭2 폼 --- */
  function setupLeaveForm() {
    var salary = $('l-salary');
    if (!salary) return;

    ['l-salary', 'l-granted', 'l-used-june', 'l-used-end', 'l-deduct'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', runLeave);
      if (el) el.addEventListener('change', runLeave);
    });

    var sync = $('l-sync');
    if (sync) sync.addEventListener('click', function () {
      if (!state.pay) runPaycheck();
      if (state.pay && salary) {
        salary.value = String(state.pay.baseSalary);
        runLeave();
      }
    });

    var reset = $('l-reset');
    if (reset) reset.addEventListener('click', function () {
      if (salary) salary.value = '2542700';
      if ($('l-granted')) $('l-granted').value = '21';
      if ($('l-used-june')) $('l-used-june').value = '8';
      if ($('l-used-end')) $('l-used-end').value = '14';
      if ($('l-deduct')) $('l-deduct').value = '0';
      runLeave();
    });

    runLeave();
  }

  function runLeave() {
    var salary = $('l-salary');
    if (!salary) return;
    var result = calcLeaveCompensation({
      monthlySalary: num(salary, 0),
      grantedDays: num($('l-granted'), 0),
      usedByJune: num($('l-used-june'), 0),
      usedByYearEnd: num($('l-used-end'), 0),
      deductionDays: num($('l-deduct'), 0)
    });
    state.leave = result;

    setText('l-daily', won(result.dailyRate));
    setText('l-total', won(result.totalAmount));
    setText('l-total-days', result.totalDays + '일');
    setText('l-row-daily', won(result.dailyRate) + '원');
    setText('l-row-june', won(result.juneAmount) + '원');
    setText('l-row-yearend', won(result.yearEndAmount) + '원');
    setText('l-row-total', won(result.totalAmount) + '원');
    setText('l-remain-june', result.remainJune + '일');
    setText('l-remain-end', result.remainEnd + '일');
    setText('l-june-amount', won(result.juneAmount) + '원');
    setText('l-june-days', result.juneEligible
      ? '6월 30일 잔여 ' + result.remainJune + '일 → ' + result.juneDays + '일분'
      : '6월 30일 잔여 ' + result.remainJune + '일(10일 미만) → 미지급');
    setText('l-yearend-amount', won(result.yearEndAmount) + '원');
    setText('l-yearend-days', result.yearEndDays + '일분');

    var badge = $('l-june-badge');
    if (badge) {
      badge.textContent = result.juneEligible ? '6월분 지급 대상' : '6월분 지급 대상 아님';
      badge.className = 'tag' + (result.juneEligible ? '' : ' tag--taxfree');
    }
    var capNote = $('l-cap-note');
    if (capNote) {
      capNote.hidden = !result.capped;
    }
  }

  /* --- 탭3 폼 --- */
  function setupTravelForm() {
    var root = $('travel-form');
    if (!root) return;

    Array.prototype.forEach.call(root.querySelectorAll('input, select'), function (el) {
      el.addEventListener('input', runTravel);
      el.addEventListener('change', function () {
        toggleTravelMode();
        runTravel();
      });
    });
    toggleTravelMode();
    runTravel();
  }

  function toggleTravelMode() {
    var checked = document.querySelector('input[name="t-mode"]:checked');
    var mode = checked ? checked.value : 'local';
    var localBox = $('t-local-fields');
    var outBox = $('t-out-fields');
    if (localBox) localBox.hidden = mode !== 'local';
    if (outBox) outBox.hidden = mode !== 'out';
    var localResult = $('t-result-local');
    var outResult = $('t-result-out');
    if (localResult) localResult.hidden = mode !== 'local';
    if (outResult) outResult.hidden = mode !== 'out';
    var localTable = $('t-breakdown-local');
    var outTable = $('t-breakdown-out');
    if (localTable) localTable.hidden = mode !== 'local';
    if (outTable) outTable.hidden = mode !== 'out';
    var extraNote = $('t-out-extra-note');
    if (extraNote) extraNote.hidden = mode !== 'out';
  }

  function runTravel() {
    if (!$('travel-form')) return;
    var checked = document.querySelector('input[name="t-mode"]:checked');
    var mode = checked ? checked.value : 'local';

    if (mode === 'local') {
      var vehicleEl = document.querySelector('input[name="t-vehicle"]:checked');
      var res = calcLocalTravel({
        hours: num($('t-hours'), 0),
        vehicle: vehicleEl ? vehicleEl.value : 'none'
      });
      setText('t-local-total', won(res.amount));
      setText('t-local-base', won(res.baseAmount) + '원');
      setText('t-local-cut', res.baseAmount - res.amount > 0 ? '-' + won(res.baseAmount - res.amount) + '원' : '0원');
      setText('t-local-hours', res.hours + '시간 (' + (res.longTrip ? '4시간 이상' : '4시간 미만') + ')');
      setText('t-row-hours', res.hours + '시간');
      setText('t-row-base', won(res.baseAmount) + '원');
      setText('t-row-total', won(res.amount) + '원');
    } else {
      var official = $('t-official') && $('t-official').checked;
      var out = calcOutOfTownTravel({
        days: num($('t-days'), 1),
        nights: num($('t-nights'), 0),
        region: $('t-region') ? $('t-region').value : 'other',
        officialVehicle: official
      });
      setText('t-out-total', won(out.total));
      setText('t-out-allowance', won(out.allowanceTotal) + '원');
      setText('t-out-meal', won(out.mealTotal) + '원');
      setText('t-out-lodging', won(out.lodgingTotal) + '원');
      setText('t-out-lodging-cap', won(out.lodgingCap));
      setText('t-out-region', out.regionLabel);
      setText('t-out-days', out.days + '일 / ' + out.nights + '박');
      setText('t-out-extra', won(out.extraCap));
      setText('t-out-total-2', won(out.total) + '원');
      setText('t-row-allowance', won(out.allowanceTotal) + '원');
      setText('t-row-meal', won(out.mealTotal) + '원');
      setText('t-row-lodging', won(out.lodgingTotal) + '원');
      setText('t-row-out-total', won(out.total) + '원');
      setText('t-out-allowance-unit', official ? '1일 12,500원(공용차량 1/2)' : '1일 25,000원');
    }
  }

  /* ------------------------------------------------------------
     8. 내보내기
     ------------------------------------------------------------ */
  return {
    PAY_TABLE_2026: PAY_TABLE_2026,
    RATES: RATES,
    LODGING_CAP: LODGING_CAP,
    TAX_RATE_OPTIONS: TAX_RATE_OPTIONS,
    SAMPLE_PRESETS: SAMPLE_PRESETS,
    floorTo10: floorTo10,
    normalizeTaxRate: normalizeTaxRate,
    getSalary: getSalary,
    maxHopbong: maxHopbong,
    jeonggeunRate: jeonggeunRate,
    longevityBonus: longevityBonus,
    familyAllowance: familyAllowance,
    overtimeUnit: overtimeUnit,
    earnedIncomeDeduction: earnedIncomeDeduction,
    annualIncomeTax: annualIncomeTax,
    calcPaycheck: calcPaycheck,
    calcLeaveCompensation: calcLeaveCompensation,
    calcLocalTravel: calcLocalTravel,
    calcOutOfTownTravel: calcOutOfTownTravel,
    _boot: boot
  };
});
