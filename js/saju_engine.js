/*!
 * saju_engine.js — 만세력 계산 엔진 (JavaScript · 브라우저용)
 * saju_calc.py(파이썬 엔진)의 규칙을 그대로 옮긴 포트. LLM 계산 없음.
 *
 * 데이터: window.JIEQI_KST (24절기 KST 시각 표, 1900~2100)
 *         window.KOREAN_LUNAR_DATA (한국 음력 표, 1000~2050)
 *
 * 규칙 요약
 *  - 년주: 입춘 KST 시각 이상이면 그 해, 미만이면 전 해 → (연도-4)%10, %12
 *  - 월주: 12절(입춘·경칩·청명·입하·망종·소서·입추·백로·한로·입동·대설·소한)로 월지 결정
 *  - 일주: (JDN + 49) % 60, 진태양시 23:00 이후는 다음 날(야자시)
 *  - 시주: 시지 = ((시+1)//2)%12, 시간 = (일간*2 + 시지)%10
 *  - 진태양시: KST + (경도-135)*4분 + 균시차(NOAA)
 *  - 대운: 양년 남·음년 여 = 순행, 대운수 = 절기까지 일수 ÷ 3 (3일=1년)
 */
(function (global) {
  'use strict';

  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const STEMS_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const BRANCHES_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const STEM_ELEM = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  const BRANCH_ELEM = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
  const ELEMS = ['목', '화', '토', '금', '수'];
  const ELEM_HANJA = { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' };
  const STEM_YY = ['양', '음', '양', '음', '양', '음', '양', '음', '양', '음'];
  const BRANCH_YY = ['양', '음', '양', '음', '양', '음', '양', '음', '양', '음', '양', '음'];
  const HIDDEN = {
    '子': ['癸'], '丑': ['己', '癸', '辛'], '寅': ['甲', '丙', '戊'], '卯': ['乙'],
    '辰': ['戊', '乙', '癸'], '巳': ['丙', '庚', '戊'], '午': ['丁', '己'], '未': ['己', '丁', '乙'],
    '申': ['庚', '壬', '戊'], '酉': ['辛'], '戌': ['戊', '辛', '丁'], '亥': ['壬', '甲']
  };
  const TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  const TWELVE_STAGES = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const STAGE_START = { '甲': '亥', '乙': '午', '丙': '寅', '丁': '酉', '戊': '寅', '己': '酉', '庚': '巳', '辛': '子', '壬': '申', '癸': '卯' };
  const SECTION_JIE = ['입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한'];
  const JIEQI_HANJA = {
    '소한': '小寒', '대한': '大寒', '입춘': '立春', '우수': '雨水', '경칩': '驚蟄', '춘분': '春分',
    '청명': '淸明', '곡우': '穀雨', '입하': '立夏', '소만': '小滿', '망종': '芒種', '하지': '夏至',
    '소서': '小暑', '대서': '大暑', '입추': '立秋', '처서': '處暑', '백로': '白露', '추분': '秋分',
    '한로': '寒露', '상강': '霜降', '입동': '立冬', '소설': '小雪', '대설': '大雪', '동지': '冬至'
  };
  const REGIONS = {
    '서울': { lng: 126.978, label: '서울' }, '부산': { lng: 129.075, label: '부산' }, '대구': { lng: 128.601, label: '대구' },
    '인천': { lng: 126.705, label: '인천' }, '광주': { lng: 126.852, label: '광주' }, '대전': { lng: 127.385, label: '대전' },
    '울산': { lng: 129.311, label: '울산' }, '세종': { lng: 127.290, label: '세종' }, '수원': { lng: 127.010, label: '수원(경기)' },
    '춘천': { lng: 127.730, label: '춘천(강원)' }, '청주': { lng: 127.490, label: '청주(충북)' }, '천안': { lng: 127.113, label: '천안(충남)' },
    '전주': { lng: 127.148, label: '전주(전북)' }, '무안': { lng: 126.480, label: '무안(전남)' }, '안동': { lng: 128.730, label: '안동(경북)' },
    '창원': { lng: 128.682, label: '창원(경남)' }, '제주': { lng: 126.532, label: '제주' }, '해외/기타': { lng: 127.000, label: '기타(경도 127° 기준)' }
  };
  const STANDARD_MERIDIAN = 135.0;
  const DAY_MS = 86400000;

  // ---------------- 날짜 유틸 (모두 'KST 벽시계'를 UTC 필드에 담아 다룬다) ----------------
  function kst(y, mo, d, h, mi, s) { return new Date(Date.UTC(y, mo - 1, d, h || 0, mi || 0, s || 0)); }
  function pad(n, w) { return String(n).padStart(w || 2, '0'); }
  function fmt(dt) {
    return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1) + '-' + pad(dt.getUTCDate()) + ' ' +
      pad(dt.getUTCHours()) + ':' + pad(dt.getUTCMinutes()) + ':' + pad(dt.getUTCSeconds());
  }
  function fmtMin(dt) {
    return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1) + '-' + pad(dt.getUTCDate()) + ' ' +
      pad(dt.getUTCHours()) + ':' + pad(dt.getUTCMinutes());
  }
  function isoDate(dt) {
    return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1) + '-' + pad(dt.getUTCDate());
  }
  function addDays(dt, n) { return new Date(dt.getTime() + n * DAY_MS); }

  // ---------------- 절기 ----------------
  function jieqiYear(year) {
    const Y = global.JIEQI_KST;
    const row = Y && Y.years && Y.years[String(year)];
    if (!row) throw new Error('절기 표 범위 밖입니다: ' + year + '년 (지원 ' + (Y ? Y.range.join('~') : '?') + '년)');
    return Y.order.map(function (name, i) {
      const code = row[i];
      const dt = kst(year, +code.slice(0, 2), +code.slice(2, 4), +code.slice(4, 6), +code.slice(6, 8), +code.slice(8, 10));
      return { name: name, hanja: JIEQI_HANJA[name], dt: dt, idx: i };
    });
  }
  function getJieqi(name, year) {
    const list = jieqiYear(year);
    for (let i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
    throw new Error('절기 없음: ' + name + ' ' + year);
  }
  function allSectionJieNear(dt) {
    const y = dt.getUTCFullYear();
    const items = [];
    [y - 1, y, y + 1].forEach(function (yy) {
      try {
        jieqiYear(yy).forEach(function (j) { if (SECTION_JIE.indexOf(j.name) >= 0) items.push(j); });
      } catch (e) { /* 범위 밖 연도는 건너뜀 */ }
    });
    items.sort(function (a, b) { return a.dt - b.dt; });
    return items;
  }

  // ---------------- 한국 음력 변환 (korean_lunar_calendar 포트) ----------------
  const SOLAR_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31, 29];
  const LD_BASE = global.KOREAN_LUNAR_BASE_YEAR || 1000;
  const LD = global.KOREAN_LUNAR_DATA || [];
  const lunarPrefix = [], solarPrefix = [];
  (function buildPrefix() {
    let lsum = 0, ssum = 0;
    for (let y = LD_BASE; y <= 2051; y++) {
      lunarPrefix[y] = lsum;      // 해 y 이전까지의 음력 일수 합 (1000..y-1)
      solarPrefix[y] = ssum;      // 해 y 이전까지의 양력 일수 합 (1000..y-1)
      if (y <= 2050) {
        const ld = LD[y - LD_BASE];
        lsum += (ld >> 17) & 0x1FF;
        ssum += ((ld >> 30) & 1) ? 366 : 365;
      }
    }
  })();
  function lunarData(y) { return LD[y - LD_BASE]; }
  function intercalMonth(ld) { return (ld >> 12) & 0xF; }
  function lunarDaysInMonth(y, month, isLeap) {
    const ld = lunarData(y);
    if (isLeap && intercalMonth(ld) === month) return ((ld >> 16) & 1) ? 30 : 29;
    return ((ld >> (12 - month)) & 1) ? 30 : 29;
  }
  function lunarDaysBeforeBaseMonth(y, month, isLeap) {
    let days = 0;
    if (month > 0) {
      for (let m = 1; m <= month; m++) days += lunarDaysInMonth(y, m, false);
      if (isLeap) {
        const im = intercalMonth(lunarData(y));
        if (im > 0 && im < month + 1) days += lunarDaysInMonth(y, im, true);
      }
    }
    return days;
  }
  function lunarAbsDays(y, m, d, isLeap) {
    let days = lunarPrefix[y] + lunarDaysBeforeBaseMonth(y, m - 1, true) + d;
    if (isLeap && intercalMonth(lunarData(y)) === m) days += lunarDaysInMonth(y, m, false);
    return days;
  }
  function isSolarLeap(y) { return ((lunarData(y) >> 30) & 1) > 0; }
  function solarDaysInMonth(y, month) {
    if (month === 2 && isSolarLeap(y)) return 29;
    return SOLAR_DAYS[month - 1];
  }
  function solarDaysBeforeBaseMonth(y, month) {
    let days = 0;
    for (let m = 1; m <= month; m++) days += solarDaysInMonth(y, m);
    return days;
  }
  function solarAbsDays(y, m, d) {
    return solarPrefix[y] + solarDaysBeforeBaseMonth(y, m - 1) + d - 43;
  }
  function lunarToSolar(y, m, d, leap) {
    const val = y * 10000 + m * 100 + d;
    if (!(val >= 10000101 && val <= 20501118)) throw new Error('음력 변환은 1000~2050년만 지원합니다.');
    if (!(m >= 1 && m <= 12) || d < 1) throw new Error('음력 날짜가 올바르지 않습니다.');
    if (leap && intercalMonth(lunarData(y)) !== m) throw new Error('이 해에는 ' + m + '월 윤달이 없습니다.');
    if (d > lunarDaysInMonth(y, m, leap)) throw new Error('음력 날짜가 올바르지 않습니다.');
    const abs = lunarAbsDays(y, m, d, leap);
    const sy = abs < solarAbsDays(y + 1, 1, 1) ? y : y + 1;
    for (let mo = 12; mo >= 1; mo--) {
      const base = solarAbsDays(sy, mo, 1);
      if (abs >= base) return { year: sy, month: mo, day: abs - base + 1 };
    }
    throw new Error('음력 변환 실패');
  }
  function solarToLunar(y, m, d) {
    if (!(y >= 1000 && y <= 2050)) return null;
    const abs = solarAbsDays(y, m, d);
    const ly = abs >= lunarAbsDays(y, 1, 1, false) ? y : y - 1;
    for (let mo = 12; mo >= 1; mo--) {
      const base = lunarAbsDays(ly, mo, 1, false);
      if (abs >= base) {
        let isLeap = false;
        if (intercalMonth(lunarData(ly)) === mo) isLeap = abs >= lunarAbsDays(ly, mo, 1, true);
        const day = abs - lunarAbsDays(ly, mo, 1, isLeap) + 1;
        return { year: ly, month: mo, day: day, leap: isLeap };
      }
    }
    return null;
  }

  // ---------------- 진태양시 ----------------
  function dayOfYear(dt) {
    const start = Date.UTC(dt.getUTCFullYear(), 0, 1);
    return Math.floor((Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()) - start) / DAY_MS) + 1;
  }
  function equationOfTimeMinutes(dt) {
    const n = dayOfYear(dt);
    const hour = dt.getUTCHours() + dt.getUTCMinutes() / 60.0;
    const gamma = 2 * Math.PI / 365.0 * (n - 1 + (hour - 12) / 24.0);
    return 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  }
  function trueSolarTime(kstDt, lng) {
    const lngCorr = (lng - STANDARD_MERIDIAN) * 4.0;
    const eot = equationOfTimeMinutes(kstDt);
    const total = lngCorr + eot;
    return {
      dt: new Date(kstDt.getTime() + total * 60000),
      lng_corr_min: Math.round(lngCorr * 100) / 100, eot_min: Math.round(eot * 100) / 100,
      total_min: Math.round(total * 100) / 100
    };
  }

  // ---------------- 60갑자 · 십성 · 12운성 ----------------
  function gregorianJdn(y, m, d) {
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayGanzhiIndex(y, m, d) { return ((gregorianJdn(y, m, d) + 49) % 60 + 60) % 60; }
  function ganzhiOf(idx) { idx = ((idx % 60) + 60) % 60; return [idx % 10, idx % 12]; }
  function gzIndex(stemIdx, branchIdx) {
    for (let i = 0; i < 60; i++) if (i % 10 === ((stemIdx % 10) + 10) % 10 && i % 12 === ((branchIdx % 12) + 12) % 12) return i;
    throw new Error('간지 조합 오류');
  }
  function tenGod(dayStemIdx, otherStemIdx) {
    const dElem = Math.floor(dayStemIdx / 2), oElem = Math.floor(otherStemIdx / 2);
    const same = (dayStemIdx % 2) === (otherStemIdx % 2);
    if (oElem === dElem) return same ? '비견' : '겁재';
    if (oElem === (dElem + 1) % 5) return same ? '식신' : '상관';
    if (oElem === (dElem + 2) % 5) return same ? '편재' : '정재';
    if (oElem === (dElem + 3) % 5) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }
  function twelveStage(dayStemIdx, branchIdx) {
    const start = BRANCHES.indexOf(STAGE_START[STEMS[dayStemIdx]]);
    const yang = dayStemIdx % 2 === 0;
    const step = yang ? ((branchIdx - start) % 12 + 12) % 12 : ((start - branchIdx) % 12 + 12) % 12;
    return TWELVE_STAGES[step];
  }

  const CHEONEUN = { '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'], '丙': ['亥', '酉'], '丁': ['亥', '酉'], '壬': ['卯', '巳'], '癸': ['卯', '巳'], '辛': ['午', '寅'] };
  const YANGIN = { '甲': '卯', '丙': '午', '戊': '午', '庚': '酉', '壬': '子' };
  const SAMHAP = { '寅午戌': ['卯', '申', '戌'], '申子辰': ['酉', '寅', '辰'], '巳酉丑': ['午', '亥', '丑'], '亥卯未': ['子', '巳', '未'] };
  function samhapKey(b) { for (const k in SAMHAP) if (k.indexOf(b) >= 0) return k; return '寅午戌'; }
  function gongmang(dayGzIdx) {
    const firstBranch = [0, 10, 8, 6, 4, 2][Math.floor(dayGzIdx / 10)];
    return [BRANCHES[(firstBranch - 2 + 12) % 12], BRANCHES[(firstBranch - 1 + 12) % 12]];
  }
  function calcSinsal(dayStemIdx, dayGzIdx, yearBranch, allBranches) {
    const out = [];
    const ds = STEMS[dayStemIdx];
    const ce = CHEONEUN[ds].filter(function (b) { return allBranches.indexOf(b) >= 0; });
    if (ce.length) out.push({ name: '천을귀인', branch: ce[0], basis: '일간 ' + ds });
    if (YANGIN[ds] && allBranches.indexOf(YANGIN[ds]) >= 0) out.push({ name: '양인', branch: YANGIN[ds], basis: '일간 ' + ds });
    const s = SAMHAP[samhapKey(yearBranch)];
    if (allBranches.indexOf(s[0]) >= 0) out.push({ name: '도화', branch: s[0], basis: '년지 ' + yearBranch });
    if (allBranches.indexOf(s[1]) >= 0) out.push({ name: '역마', branch: s[1], basis: '년지 ' + yearBranch });
    if (allBranches.indexOf(s[2]) >= 0) out.push({ name: '화개', branch: s[2], basis: '년지 ' + yearBranch });
    const gm = gongmang(dayGzIdx);
    for (let i = 0; i < gm.length; i++) if (allBranches.indexOf(gm[i]) >= 0) {
      out.push({ name: '공망', branch: gm[i], basis: '일주 ' + STEMS[dayGzIdx % 10] + BRANCHES[dayGzIdx % 12] });
      break;
    }
    return out;
  }

  // ---------------- 메인 계산 ----------------
  function computeSaju(inp) {
    const calendar = inp.calendar || 'solar';
    const gender = inp.gender || 'male';
    let sy, sm, sd;
    if (calendar === 'lunar') {
      const s = lunarToSolar(inp.year, inp.month, inp.day, !!inp.leapMonth);
      sy = s.year; sm = s.month; sd = s.day;
    } else { sy = inp.year; sm = inp.month; sd = inp.day; }
    if (!(sy >= 1900 && sy <= 2100)) throw new Error('출생연도는 1900~2100년만 지원합니다.');

    const timeKnown = inp.hour !== null && inp.hour !== undefined && inp.hour !== '';
    const hour = timeKnown ? +inp.hour : 12;
    const minute = timeKnown ? (+inp.minute || 0) : 0;
    const kstDt = kst(sy, sm, sd, hour, minute, 0);

    // 진태양시
    let tstInfo = null, calcDt = kstDt;
    if (inp.useTrueSolar !== false && inp.region) {
      const reg = REGIONS[inp.region];
      if (!reg) throw new Error('알 수 없는 출생지역: ' + inp.region);
      const t = trueSolarTime(kstDt, reg.lng);
      calcDt = t.dt;
      tstInfo = { region: inp.region, label: reg.label, longitude: reg.lng, lng_corr_min: t.lng_corr_min, eot_min: t.eot_min, total_min: t.total_min, true_solar_time: fmtMin(t.dt) };
    }

    // 년주
    const lichun = getJieqi('입춘', kstDt.getUTCFullYear());
    let sajuYear;
    if (kstDt >= lichun.dt) sajuYear = kstDt.getUTCFullYear();
    else sajuYear = kstDt.getUTCFullYear() - 1;
    const yearStem = ((sajuYear - 4) % 10 + 10) % 10;
    const yearBranch = ((sajuYear - 4) % 12 + 12) % 12;

    // 월주
    const jieList = allSectionJieNear(kstDt);
    let prevJie = null, nextJie = null;
    jieList.forEach(function (j) {
      if (j.dt <= kstDt) { if (!prevJie || j.dt > prevJie.dt) prevJie = j; }
      else { if (!nextJie || j.dt < nextJie.dt) nextJie = j; }
    });
    if (!prevJie) prevJie = jieList[0];
    const monthOrder = SECTION_JIE.indexOf(prevJie.name);
    const monthBranch = (2 + monthOrder) % 12;
    const monthStem = ((yearStem % 5) * 2 + 2 + monthOrder) % 10;

    // 일주
    let dayDate = { y: calcDt.getUTCFullYear(), m: calcDt.getUTCMonth() + 1, d: calcDt.getUTCDate() };
    let yajasi = false;
    if (timeKnown && calcDt.getUTCHours() >= 23) {
      const nd = addDays(calcDt, 1);
      dayDate = { y: nd.getUTCFullYear(), m: nd.getUTCMonth() + 1, d: nd.getUTCDate() };
      yajasi = true;
    }
    const dayGzIdx = dayGanzhiIndex(dayDate.y, dayDate.m, dayDate.d);
    const dayStem = dayGzIdx % 10, dayBranch = dayGzIdx % 12;

    // 시주
    let hourStem = null, hourBranch = null;
    if (timeKnown) {
      hourBranch = Math.floor((calcDt.getUTCHours() + 1) / 2) % 12;
      hourStem = (dayStem * 2 + hourBranch) % 10;
    }

    function makePillar(key, label, stemIdx, branchIdx) {
      const hidden = HIDDEN[BRANCHES[branchIdx]].map(function (h, i) {
        const hIdx = STEMS.indexOf(h);
        return { stem: h, stem_ko: STEMS_KO[hIdx], elem: STEM_ELEM[hIdx], ten_god: tenGod(dayStem, hIdx), role: i === 0 ? '정기' : (i === 1 ? '중기' : '여기') };
      });
      return {
        key: key, label: label, stem_idx: stemIdx, branch_idx: branchIdx,
        stem: STEMS[stemIdx], stem_ko: STEMS_KO[stemIdx], branch: BRANCHES[branchIdx], branch_ko: BRANCHES_KO[branchIdx],
        ganzhi: STEMS[stemIdx] + BRANCHES[branchIdx], ganzhi_ko: STEMS_KO[stemIdx] + BRANCHES_KO[branchIdx],
        stem_elem: STEM_ELEM[stemIdx], branch_elem: BRANCH_ELEM[branchIdx],
        stem_yy: STEM_YY[stemIdx], branch_yy: BRANCH_YY[branchIdx],
        ten_god: tenGod(dayStem, stemIdx), branch_ten_god: tenGod(dayStem, STEMS.indexOf(hidden[0].stem)),
        hidden: hidden, twelve_stage: twelveStage(dayStem, branchIdx)
      };
    }
    const pillars = [makePillar('year', '년주', yearStem, yearBranch), makePillar('month', '월주', monthStem, monthBranch), makePillar('day', '일주', dayStem, dayBranch)];
    if (timeKnown) pillars.push(makePillar('hour', '시주', hourStem, hourBranch));

    const elements = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    pillars.forEach(function (p) { elements[p.stem_elem] += 1; elements[p.branch_elem] += 1; });
    const weighted = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    pillars.forEach(function (p) {
      weighted[p.stem_elem] += 1; weighted[p.branch_elem] += 1;
      p.hidden.forEach(function (h) { weighted[h.elem] += (h.role === '정기' ? 0.5 : h.role === '중기' ? 0.3 : 0.2); });
    });
    Object.keys(weighted).forEach(function (k) { weighted[k] = Math.round(weighted[k] * 100) / 100; });

    const tenGodsCount = {}; TEN_GODS.forEach(function (g) { tenGodsCount[g] = 0; });
    pillars.forEach(function (p) {
      if (p.key !== 'day') tenGodsCount[p.ten_god] += 1;
      p.hidden.forEach(function (h) { if (h.role === '정기') tenGodsCount[h.ten_god] += 1; });
    });

    const allBranches = pillars.map(function (p) { return p.branch; });
    const sinsal = calcSinsal(dayStem, dayGzIdx, BRANCHES[yearBranch], allBranches);

    // 대운
    const yangYear = yearStem % 2 === 0;
    const forward = (yangYear && gender === 'male') || ((!yangYear) && gender === 'female');
    const refJie = forward ? nextJie : prevJie;
    const diffMs = forward ? (refJie.dt - kstDt) : (kstDt - refJie.dt);
    const diffDays = diffMs / 86400000;
    const convDays = diffDays * 120;
    let exY = Math.floor(convDays / 360), exM = Math.floor((convDays % 360) / 30), exD = Math.round(convDays % 30);
    if (exD >= 30) { exD -= 30; exM += 1; }
    if (exM >= 12) { exM -= 12; exY += 1; }
    let startAge = Math.floor(diffDays / 3 + 0.5); if (startAge < 1) startAge = 1;
    const monthGz = gzIndex(monthStem, monthBranch);
    const daewunList = [];
    for (let k = 1; k <= 9; k++) {
      const gz = ((monthGz + (forward ? k : -k)) % 60 + 60) % 60;
      const st = gz % 10, br = gz % 12, sAge = startAge + (k - 1) * 10;
      daewunList.push({
        step: k, ganzhi: STEMS[st] + BRANCHES[br], ganzhi_ko: STEMS_KO[st] + BRANCHES_KO[br], stem: STEMS[st], branch: BRANCHES[br],
        stem_elem: STEM_ELEM[st], branch_elem: BRANCH_ELEM[br], ten_god: tenGod(dayStem, st),
        branch_ten_god: tenGod(dayStem, STEMS.indexOf(HIDDEN[BRANCHES[br]][0])), twelve_stage: twelveStage(dayStem, br),
        start_age: sAge, end_age: sAge + 9, start_year: sy + sAge, end_year: sy + sAge + 9
      });
    }

    let lunarStr = '', lunarTuple = null;
    try {
      const l = solarToLunar(sy, sm, sd);
      if (l) { lunarStr = l.year + '년 ' + (l.leap ? '윤' : '') + l.month + '월 ' + l.day + '일'; lunarTuple = [l.year, l.month, l.day, l.leap]; }
    } catch (e) { /* 무시 */ }

    return {
      input: { year: inp.year, month: inp.month, day: inp.day, calendar: calendar, leap_month: !!inp.leapMonth, hour: timeKnown ? +inp.hour : null, minute: timeKnown ? (+inp.minute || 0) : null, time_known: timeKnown, gender: gender, region: inp.region || null, use_true_solar: inp.useTrueSolar !== false },
      solar_date: sy + '-' + pad(sm) + '-' + pad(sd),
      lunar_date: lunarStr, lunar_tuple: lunarTuple,
      kst_datetime: timeKnown ? fmt(kstDt) : sy + '-' + pad(sm) + '-' + pad(sd), true_solar: tstInfo, calc_datetime: timeKnown ? fmt(calcDt) : null, yajasi: yajasi,
      pillars: pillars,
      day_master: { stem: STEMS[dayStem], stem_ko: STEMS_KO[dayStem], elem: STEM_ELEM[dayStem], yy: STEM_YY[dayStem], title: STEMS[dayStem] + ELEM_HANJA[STEM_ELEM[dayStem]] + ' ' + STEM_YY[dayStem] + STEM_ELEM[dayStem] },
      elements: elements, elements_weighted: weighted, elements_missing: ELEMS.filter(function (e) { return elements[e] === 0; }),
      ten_gods_count: tenGodsCount, sinsal: sinsal, gongmang: gongmang(dayGzIdx),
      daewun: {
        direction: forward ? '순행' : '역행', forward: forward,
        basis: (yangYear ? '양' : '음') + '년생(년간 ' + STEMS[yearStem] + ') · ' + (gender === 'male' ? '남' : '여') + ' → ' + (forward ? '순행' : '역행'),
        ref_jie: { name: refJie.name, hanja: refJie.hanja, dt: fmt(refJie.dt) }, days_to_jie: Math.round(diffDays * 10000) / 10000,
        start_age: startAge, start_age_exact: exY + '년 ' + exM + '개월 ' + exD + '일', list: daewunList
      },
      basis: {
        saju_year: sajuYear,
        year_boundary: (kstDt >= lichun.dt) ? (kstDt.getUTCFullYear() + '년 입춘 ' + fmt(lichun.dt) + ' KST 이후') : (kstDt.getUTCFullYear() + '년 입춘 ' + fmt(lichun.dt) + ' KST 이전 → 전 해(' + sajuYear + ')'),
        month_boundary: { prev_jie: { name: prevJie.name, hanja: prevJie.hanja, dt: fmt(prevJie.dt) }, next_jie: { name: nextJie.name, hanja: nextJie.hanja, dt: fmt(nextJie.dt) } },
        day_jdn: gregorianJdn(dayDate.y, dayDate.m, dayDate.d), day_ganzhi_index: dayGzIdx
      }
    };
  }

  // ---------------- 세운 · 월별 ----------------
  function yearGanzhi(year) { return [((year - 4) % 10 + 10) % 10, ((year - 4) % 12 + 12) % 12]; }
  function sewoonSummary(year, dayStemIdx) {
    const gz = yearGanzhi(year), ys = gz[0], yb = gz[1];
    return {
      year: year, ganzhi: STEMS[ys] + BRANCHES[yb], ganzhi_ko: STEMS_KO[ys] + BRANCHES_KO[yb], stem: STEMS[ys], branch: BRANCHES[yb],
      stem_elem: STEM_ELEM[ys], branch_elem: BRANCH_ELEM[yb], ten_god: tenGod(dayStemIdx, ys),
      branch_ten_god: tenGod(dayStemIdx, STEMS.indexOf(HIDDEN[BRANCHES[yb]][0])), twelve_stage: twelveStage(dayStemIdx, yb)
    };
  }
  function monthPillarsForYear(year) {
    const out = [];
    for (let m = 1; m <= 12; m++) {
      const mid = kst(year, m, 15, 12, 0, 0);
      const list = allSectionJieNear(mid);
      let prevJie = null, nextJie = null;
      list.forEach(function (j) {
        if (j.dt <= mid) { if (!prevJie || j.dt > prevJie.dt) prevJie = j; } else { if (!nextJie || j.dt < nextJie.dt) nextJie = j; }
      });
      const order = SECTION_JIE.indexOf(prevJie.name);
      const jy = prevJie.dt.getUTCFullYear();
      const jieSajuYear = prevJie.dt >= getJieqi('입춘', jy).dt ? jy : jy - 1;
      const yg = yearGanzhi(jieSajuYear);
      const stem = ((yg[0] % 5) * 2 + 2 + order) % 10, branch = (2 + order) % 12;
      out.push({
        month: m, month_label: m + '월', ganzhi: STEMS[stem] + BRANCHES[branch], ganzhi_ko: STEMS_KO[stem] + BRANCHES_KO[branch],
        stem: STEMS[stem], branch: BRANCHES[branch],
        jie_in: { name: prevJie.name, hanja: prevJie.hanja, dt: fmtMin(prevJie.dt) }, next_jie: { name: nextJie.name, hanja: nextJie.hanja, dt: fmtMin(nextJie.dt) }
      });
    }
    return out;
  }

  global.SajuEngine = {
    STEMS: STEMS, STEMS_KO: STEMS_KO, BRANCHES: BRANCHES, BRANCHES_KO: BRANCHES_KO, STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM, STEM_YY: STEM_YY, BRANCH_YY: BRANCH_YY,
    ELEMS: ELEMS, ELEM_HANJA: ELEM_HANJA, HIDDEN: HIDDEN, TEN_GODS: TEN_GODS, REGIONS: REGIONS, JIEQI_HANJA: JIEQI_HANJA,
    computeSaju: computeSaju, jieqiYear: jieqiYear, lunarToSolar: lunarToSolar, solarToLunar: solarToLunar,
    trueSolarTime: trueSolarTime, equationOfTimeMinutes: equationOfTimeMinutes,
    tenGod: tenGod, twelveStage: twelveStage, sewoonSummary: sewoonSummary, monthPillarsForYear: monthPillarsForYear
  };
})(typeof window !== 'undefined' ? window : globalThis);
