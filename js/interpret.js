/*!
 * interpret.js — 명식 → 5쪽 맛보기 리포트 모델 (브라우저용 · 운명팔자 쉬운 말투)
 * interpretation.py 의 규칙을 옮긴 포트. 문장은 window.SAJU_CONTENT(쉬운 말 해석 팩)에서 조합.
 */
(function (global) {
  'use strict';
  const E = global.SajuEngine;
  const C = global.SAJU_CONTENT;
  const ELEM_COLORS = { '목': '#4E8A5C', '화': '#C8573F', '토': '#B08948', '금': '#8E8E96', '수': '#3E6C9E' };
  const BRAND = '운명팔자';
  const BRAND_FULL = '운명팔자 사주';

  const STEM_NAME_KO = { '甲': '갑목', '乙': '을목', '丙': '병화', '丁': '정화', '戊': '무토', '己': '기토', '庚': '경금', '辛': '신금', '壬': '임수', '癸': '계수' };
  const GROUP_ORDER = ['비겁', '식상', '재성', '관성', '인성'];
  const GROUP_EASY = { '비겁': '나를 세우는 힘', '식상': '꺼내는 힘', '재성': '돈이 모이는 그릇', '관성': '나를 다잡는 힘', '인성': '나를 채우는 힘' };
  const GROUP_SHORT = { '비겁': '추진력', '식상': '표현', '재성': '재물', '관성': '책임', '인성': '배움' };
  const TEN_GOD_EASY = {
    '비견': '내 힘·독립', '겁재': '승부·추진', '식신': '표현·창작', '상관': '재능·재치',
    '편재': '큰돈·기회', '정재': '알짜 수입', '편관': '압박·승부', '정관': '직책·신뢰',
    '편인': '새 배움·영감', '정인': '귀인·보호'
  };
  const STAGE_EASY = {
    '장생': '싹트기', '목욕': '갈아입기', '관대': '옷 입고 나서기', '임관': '자리 잡기',
    '제왕': '가장 강한 때', '쇠': '기운 꺾이기', '병': '쉬어 가기', '사': '갈무리',
    '묘': '창고에 넣기', '절': '끊고 새 출발', '태': '품 안에 싹', '양': '자라나는 때'
  };
  const PILLAR_EASY = { year: '태어난 해', month: '태어난 달', day: '나 (중심)', hour: '태어난 시각' };
  const DIRECTION_EASY = { '순행': '앞으로 뻗는 흐름', '역행': '안으로 다지는 흐름' };

  const MONTH_LINES = {
    '비견': '내 힘을 세우는 달 · 혼자 밀어붙이기보다 체력을 아끼고 계획을 다듬기',
    '겁재': '경쟁과 지출이 늘기 쉬운 달 · 큰 결제와 동업 조건은 한 번 더 확인',
    '식신': '표현과 결과물이 트이는 달 · 콘텐츠·상품 출시·새 시도에 좋아요',
    '상관': '재능이 드러나는 달 · 말과 계약서는 한 번 더 점검',
    '편재': '큰돈과 기회가 열리는 달 · 욕심보다 현금 흐름 관리',
    '정재': '안정된 수입이 쌓이는 달 · 계획한 일을 차분히 마무리',
    '편관': '압박과 승부가 강한 달 · 무리한 확장보다 방어와 체력 관리',
    '정관': '직책·계약·자리가 잡히는 달 · 공식적인 절차와 신뢰가 힘',
    '편인': '새 배움과 전환의 영감이 오는 달 · 혼자 정리하는 시간이 약',
    '정인': '배움·귀인·보호가 따르는 달 · 공부·재충전·어른의 조언이 도움'
  };
  const MONTH_SIGNAL = {
    '식신': ['move', '움직이는 달'], '상관': ['move', '움직이는 달'], '편재': ['move', '움직이는 달'], '정재': ['move', '움직이는 달'],
    '편관': ['check', '점검하는 달'], '정관': ['check', '점검하는 달'], '겁재': ['check', '점검하는 달'],
    '비견': ['charge', '충전하는 달'], '편인': ['charge', '충전하는 달'], '정인': ['charge', '충전하는 달']
  };
  const ELEM_MISSING_BODY = {
    '금': "쇠(금) 기운은 결단·규율·마감입니다. 쇠가 없다고 해서 돈을 못 버는 것이 아니라, '끊고 맺는 장치'를 일부러 만들어야 한다는 뜻입니다. 지출 한도·재고 기준·마감일을 숫자로 정해 두면 약점이 보완됩니다.",
    '목': '나무(목) 기운은 시작·기획·성장입니다. 나무가 없다고 해서 성장하지 못하는 것이 아니라, 장기 목표와 배움의 루틴을 일부러 만들어야 한다는 뜻입니다.',
    '화': '불(화) 기운은 표현·열정·인지도입니다. 불이 없다고 해서 능력이 없는 것이 아니라, 결과물을 밖으로 보여 주는 습관이 필요하다는 뜻입니다.',
    '토': '흙(토) 기운은 안정·축적·신뢰입니다. 흙이 없다고 해서 돈을 못 모으는 것이 아니라, 자동 저축·재고 관리처럼 쌓는 구조를 먼저 만들어야 한다는 뜻입니다.',
    '수': '물(수) 기운은 지혜·유연·휴식입니다. 물이 없다고 해서 사람이 모자란 것이 아니라, 쉬고 정보를 모으는 시간을 의도적으로 두어야 한다는 뜻입니다.'
  };
  const YUKHAP = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']];
  function isYukhap(a, b) {
    return YUKHAP.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); });
  }
  function groupCounts(t) {
    return {
      '비겁': t['비견'] + t['겁재'], '식상': t['식신'] + t['상관'], '재성': t['편재'] + t['정재'],
      '관성': t['편관'] + t['정관'], '인성': t['편인'] + t['정인']
    };
  }
  function elementSentences(elements) {
    const out = [];
    const info = C.elements;
    let top = E.ELEMS[0];
    E.ELEMS.forEach(function (e) { if (elements[e] > elements[top]) top = e; });
    let low = E.ELEMS[0];
    E.ELEMS.forEach(function (e) { if (elements[e] < elements[low]) low = e; });
    const missing = E.ELEMS.filter(function (e) { return elements[e] === 0; });
    if (elements[top] >= 2) out.push(info[top].name + ' 기운이 ' + elements[top] + '개로 가장 두텁습니다 — 이 기운은 ' + info[top].desc + '입니다.');
    if (missing.length) missing.forEach(function (e) { out.push(info[e].name + ' 기운이 0개입니다. ' + info[e].missing); });
    else if (elements[low] === 1) out.push(info[low].name + ' 기운이 1개로 옅습니다. ' + info[low].weak);
    return out;
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function monthly2027(dayStemIdx) {
    return E.monthPillarsForYear(2027).map(function (mp) {
      const st = E.STEMS.indexOf(mp.stem);
      const tgStem = E.tenGod(dayStemIdx, st);
      const tgBranch = E.tenGod(dayStemIdx, E.STEMS.indexOf(E.HIDDEN[mp.branch][0]));
      const sig = MONTH_SIGNAL[tgStem] || ['charge', '충전하는 달'];
      return {
        month: mp.month, month_label: mp.month_label, ganzhi: mp.ganzhi, ganzhi_ko: mp.ganzhi_ko,
        jie_in_name: mp.jie_in.name, jie_in_date: mp.jie_in.dt.slice(5, 10).replace('-', '.'), jie_in_dt: mp.jie_in.dt,
        ten_god_stem: tgStem, ten_god_branch: tgBranch, easy_stem: TEN_GOD_EASY[tgStem] || tgStem,
        signal: sig[0], signal_label: sig[1], line: MONTH_LINES[tgStem] || ''
      };
    });
  }
  function halfSummary(monthly, lo, hi) {
    const sel = monthly.filter(function (m) { return lo <= m.month && m.month <= hi; });
    function names(sig) { return sel.filter(function (m) { return m.signal === sig; }).map(function (m) { return m.month + '월'; }); }
    const move = names('move'), check = names('check'), charge = names('charge');
    const parts = [];
    if (move.length) parts.push('움직이기 좋은 달은 ' + move.join(' · '));
    if (check.length) parts.push('점검할 달은 ' + check.join(' · '));
    if (charge.length) parts.push('충전할 달은 ' + charge.join(' · '));
    const tip = [];
    if (move.length) tip.push('좋은 달에는 결과물을 밖으로 꺼내고');
    if (check.length) tip.push('점검할 달에는 큰 지출·계약을 미루고');
    if (charge.length) tip.push('충전할 달에는 배우고 쉬며 다음 판을 준비하세요');
    return { months: lo + '~' + hi + '월', summary: parts.length ? parts.join(', ') + '.' : '', tip: tip.length ? tip.join(', ') + '.' : '' };
  }
  function birthLine(r) {
    const inp = r.input;
    const cal = inp.calendar === 'solar' ? '양력' : (inp.leap_month ? '음력 윤달' : '음력');
    const parts = [r.solar_date.replace(/-/g, '.'), cal];
    if (r.lunar_date) parts.push('음력 ' + r.lunar_date.replace('년 ', '.').replace('월 ', '.').replace('일', ''));
    if (inp.time_known) {
      parts.push(pad2(inp.hour) + ':' + pad2(inp.minute) + ' KST');
      if (r.true_solar) parts.push('진태양시 ' + r.true_solar.true_solar_time.slice(11) + ' (' + r.true_solar.label + ')');
    } else parts.push('출생시간 모름');
    parts.push(inp.gender === 'male' ? '남성' : '여성');
    return parts.join(' · ');
  }

  function buildReport(result, categoryKey, concern) {
    const dmIdx = result.pillars[2].stem_idx;
    const dmStem = E.STEMS[dmIdx];
    const dm = C.day_master[dmStem];
    const elements = result.elements;
    const elemsInfo = C.elements;
    const groups = groupCounts(result.ten_gods_count);
    const groupInfo = C.ten_god_groups;

    const pillars = result.pillars.map(function (p) {
      const o = Object.assign({}, p);
      o.easy_label = PILLAR_EASY[p.key] || p.label;
      o.ten_god_easy = p.key === 'day' ? '나' : (TEN_GOD_EASY[p.ten_god] || p.ten_god);
      o.branch_ten_god_easy = TEN_GOD_EASY[p.branch_ten_god] || '';
      o.twelve_easy = STAGE_EASY[p.twelve_stage] || p.twelve_stage;
      o.stem_color = ELEM_COLORS[p.stem_elem]; o.branch_color = ELEM_COLORS[p.branch_elem];
      o.hidden = p.hidden.map(function (h) { return Object.assign({}, h, { ten_god_easy: TEN_GOD_EASY[h.ten_god] || h.ten_god }); });
      o.hidden_text = o.hidden.map(function (h) { return h.stem + ' ' + h.ten_god_easy; }).join(' · ');
      return o;
    });
    if (pillars.length === 3) pillars.push({ empty: true, label: '시주', key: 'hour', easy_label: PILLAR_EASY.hour });

    const total = E.ELEMS.reduce(function (s, e) { return s + elements[e]; }, 0);
    const maxCount = Math.max.apply(null, E.ELEMS.map(function (e) { return elements[e]; }));
    const bars = E.ELEMS.map(function (e) {
      const cnt = elements[e];
      return { elem: e, name: elemsInfo[e].name, hanja: E.ELEM_HANJA[e], count: cnt, pct: total ? Math.round(cnt / total * 100) : 0,
        height: Math.round(cnt / Math.max(1, maxCount) * 100), color: ELEM_COLORS[e], missing: cnt === 0 };
    });

    const basis = result.basis, tst = result.true_solar;
    const tstLine = tst
      ? ('진태양시 보정: ' + tst.label + ' 경도 ' + tst.longitude + '° → 경도 보정 ' + (tst.lng_corr_min > 0 ? '+' : '') + tst.lng_corr_min.toFixed(1) + '분 + 균시차 ' + (tst.eot_min > 0 ? '+' : '') + tst.eot_min.toFixed(1) + '분 = ' + (tst.total_min > 0 ? '+' : '') + tst.total_min.toFixed(1) + '분 → ' + tst.true_solar_time)
      : '진태양시 보정 없음 (한국표준시 그대로 사용)';
    const basisLines = [
      { label: '해 경계', text: basis.year_boundary + ' → ' + pillars[0].ganzhi + '년 (' + basis.saju_year + ')' },
      { label: '달 경계', text: '직전 절기 ' + basis.month_boundary.prev_jie.name + '(' + basis.month_boundary.prev_jie.hanja + ') ' + basis.month_boundary.prev_jie.dt + ' KST 경과 · 다음 절기 ' + basis.month_boundary.next_jie.name + ' ' + basis.month_boundary.next_jie.dt + ' KST → ' + pillars[1].ganzhi + '월' },
      { label: '태어난 날', text: '양력 ' + result.solar_date + ' · 율리우스일 JDN ' + basis.day_jdn + ' → (' + basis.day_jdn + ' + 49) mod 60 = ' + basis.day_ganzhi_index + ' → ' + pillars[2].ganzhi + '일' },
      { label: '시각', text: pillars.length > 3 ? (tstLine + ' → ' + pillars[3].branch_ko + '시 → ' + pillars[3].ganzhi + '시') : '출생시간 미상 → 시주 제외(3기둥)' },
      { label: '음력', text: (result.lunar_date || '변환 범위 밖') + ' (한국 음력 · KST 신월 기준)' }
    ];

    // ---- 01 성격과 강점 ----
    const strength = dm.strength.slice();
    const shadow = dm.shadow.slice();
    if (groups['재성'] >= 2) strength.push('돈이 모이는 그릇이 ' + groups['재성'] + '개 — 돈과 현실을 읽는 감각이 좋고, 결과를 수익으로 바꾸는 힘이 있습니다.');
    if (groups['인성'] >= 2) strength.push('나를 채우는 힘이 ' + groups['인성'] + '개 — 배움과 기획, 어른·귀인의 도움이 따르는 구조입니다.');
    if (groups['관성'] === 0) {
      strength.push('나를 다잡는 힘이 0 — 조직의 서열보다 스스로 판을 만드는 사업·프리랜서형입니다.');
      shadow.push('자유로운 만큼 마감·규율·경계가 느슨해지기 쉽습니다. 마감일·한도처럼 숫자로 된 기준이 필요합니다.');
    }
    if (groups['식상'] >= 2) strength.push('꺼내는 힘이 ' + groups['식상'] + '개 — 생각을 말·글로 잘 표현하고, 결과물로 보여 주는 데 강합니다.');

    // ---- 02·03 재물·직업 카드 ----
    const career = [];
    const jae = groups['재성'];
    if (jae >= 2) {
      career.push({
        title: '돈이 모이는 그릇 — 돈의 기운 ' + jae + '개',
        body: "돈·현실을 다루는 기운이 두텁다는 것은 '돈을 벌 기회를 알아보는 눈'이 있다는 뜻입니다. 다만 돈을 쫓을수록 몸과 마음이 먼저 지치기 쉬우니, 기회를 잡되 체력·휴식·현금 흐름을 함께 챙겨야 오래 갑니다."
      });
    } else if (jae === 1) {
      career.push({
        title: '돈이 모이는 그릇 — 돈의 기운 1개',
        body: '돈의 기운이 알맞게 놓여 있습니다. 크게 벌리기보다 한 우물을 깊게 파서 안정된 수입을 만드는 방식이 잘 맞습니다. 작은 수입이라도 꾸준히 쌓아 규모를 키우는 쪽이 유리합니다.'
      });
    } else {
      career.push({
        title: '돈이 모이는 그릇 — 돈의 기운 0개',
        body: '돈을 직접 쫓기보다 내 이름·기술·관계를 먼저 쌓아 돈이 따라오게 하는 구조입니다. 당장의 큰 수익보다, 사람들이 나를 찾아오는 통로(콘텐츠·기술·신뢰)를 만드는 데 힘을 쓰세요.'
      });
    }
    if (groups['식상'] >= 1 && jae >= 1) {
      career.push({
        title: '꺼내는 힘 → 돈의 그릇: 결과물이 돈이 되는 구조',
        body: '표현·결과물의 힘 ' + groups['식상'] + '개가 돈의 기운 ' + jae + '개로 이어집니다. 콘텐츠·상품·서비스처럼 \'보여 줄 수 있는 결과물\'이 수익으로 바뀌는 길이 가장 자연스럽습니다. 말만 앞서는 유행보다, 직접 만들어 파는 작은 상품에서 승부가 납니다.'
      });
    }
    if (groups['인성'] >= 2) {
      career.push({
        title: '나를 채우는 힘 ' + groups['인성'] + '개 — 배움과 귀인이 밑천',
        body: '배움·보호를 받는 힘이 두터워, 배움·자격·기획·어른의 조언이 돈의 밑천이 됩니다. 혼자 끙끙대기보다 한 번 배워서 두 번 쓰는 방식이 잘 맞습니다.'
      });
    }
    if (result.elements_missing.length) {
      const miss = result.elements_missing[0];
      career.push({
        title: elemsInfo[miss].name + ' 기운 0개 — 비어 있는 ' + elemsInfo[miss].name + '(' + E.ELEM_HANJA[miss] + ')를 채우는 법',
        body: ELEM_MISSING_BODY[miss] || ''
      });
    }
    const dmBranch = pillars[2].branch;
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      if (!p.empty && p.key !== 'day' && isYukhap(dmBranch, p.branch)) {
        career.push({
          title: '함께하는 사람이 곧 자산 — 귀인 복',
          body: '태어난 날의 아래 글자 ' + dmBranch + '가 ' + (PILLAR_EASY[p.key] || p.label) + '의 아래 글자 ' + p.branch + '와 서로 손을 맞잡는 사이(육합)입니다. 배우자·동료 자리가 주변과 잘 엮이는 구조라, 함께하는 사람과 파트너가 곧 큰 자산이 됩니다.'
        });
        break;
      }
    }

    const sw = E.sewoonSummary(2027, dmIdx);
    const monthly = monthly2027(dmIdx);
    const tgBy = C.sewoon_2027.by_ten_god;
    const swStemEasy = TEN_GOD_EASY[sw.ten_god] || sw.ten_god;
    const swBranchEasy = TEN_GOD_EASY[sw.branch_ten_god] || sw.branch_ten_god;
    const sewoonLine = '위 기운 ' + swStemEasy + '(' + (tgBy[sw.ten_god] || '') + ') · 아래 기운 ' + swBranchEasy + '(' + (tgBy[sw.branch_ten_god] || '') + ')';
    let dwNow = null;
    result.daewun.list.forEach(function (d) { if (!dwNow && d.start_year <= 2027 && 2027 <= d.end_year) dwNow = d; });
    if (dwNow) {
      dwNow = Object.assign({}, dwNow);
      dwNow.ten_god_easy = TEN_GOD_EASY[dwNow.ten_god] || dwNow.ten_god;
      dwNow.branch_ten_god_easy = TEN_GOD_EASY[dwNow.branch_ten_god] || dwNow.branch_ten_god;
      dwNow.ten_god_note = tgBy[dwNow.ten_god] || '';
    }
    const dwSteps = result.daewun.list.slice(0, 5).map(function (d) {
      return Object.assign({}, d, { ten_god_easy: TEN_GOD_EASY[d.ten_god] || d.ten_god, branch_ten_god_easy: TEN_GOD_EASY[d.branch_ten_god] || d.branch_ten_god });
    });
    const half1 = halfSummary(monthly, 1, 6);
    const half2 = halfSummary(monthly, 7, 12);

    const toc = global.SAJU_TOC || [];
    const topElem = E.ELEMS.reduce(function (a, e) { return elements[e] > elements[a] ? e : a; }, E.ELEMS[0]);
    const coverSummary = [
      { k: '나를 상징하는 글자', v: STEM_NAME_KO[dmStem] + ' · ' + dm.keywords[0] },
      { k: '가장 강한 기운', v: elemsInfo[topElem].name + ' ' + elements[topElem] + '개' },
      { k: '비어 있는 기운', v: result.elements_missing.length ? result.elements_missing.map(function (e) { return elemsInfo[e].name; }).join('·') + ' 0개' : '없음' },
      { k: '10년 큰 흐름 시작', v: result.daewun.start_age + '세 무렵' }
    ];
    const directionEasy = DIRECTION_EASY[result.daewun.direction] || result.daewun.direction;
    const groupBars = GROUP_ORDER.map(function (g) {
      return { key: g, label: GROUP_EASY[g], short: GROUP_SHORT[g], count: groups[g], info: groupInfo[g] };
    });

    const cat = C.categories[categoryKey] || C.categories['재물·사업'];
    let hook;
    if (groups['재성'] >= 2) hook = '이 사주는 돈의 기운이 ' + groups['재성'] + '개로 두텁고 표현·결과물의 힘이 ' + groups['식상'] + '개로 받쳐 주어, 결과물이 수익으로 바뀌는 구조입니다. ';
    else if (groups['관성'] >= 2) hook = '이 사주는 책임·자리를 지키는 힘이 ' + groups['관성'] + '개로 두터워, 조직 안에서 신뢰를 쌓을 때 강합니다. ';
    else hook = '이 사주는 ' + elemsInfo[topElem].name + ' 기운이 ' + elements[topElem] + '개로 가장 두텁습니다. ';
    const previewParagraph = cat.preview + ' ' + hook + "신청할 때 적어 주신 고민 문장을 그대로 인용해, 100쪽 리포트의 08 '내 고민 1:1 맞춤 답변'에서 두 쪽에 걸쳐 직설적으로 답합니다.";

    const readingGuide = "이 리포트는 '나'를 상징하는 " + STEM_NAME_KO[dmStem] + '(' + dm.keywords[0] + ')을 중심으로 읽습니다. 돈과 직업은 다섯 힘의 균형(돈이 모이는 그릇 ' + groups['재성'] + ' · 꺼내는 힘 ' + groups['식상'] + ' · 나를 채우는 힘 ' + groups['인성'] + ')으로, 2027년은 정미년의 기운과 지금의 10년 큰 흐름' + (dwNow ? " '" + dwNow.ganzhi_ko + "'" : '') + '을 겹쳐서 봅니다.';

    return {
      meta: { title: '운명팔자 사주 맛보기 (5쪽)', subtitle: '무료 맛보기 · 내 사주 8글자와 쉬운 풀이', brand: BRAND, brand_full: BRAND_FULL, category: cat.title, concern: concern || '', disclaimer: C.disclaimer, version: '2.0' },
      birth_line: birthLine(result), pillars: pillars,
      day_master: { stem: dmStem, stem_name: STEM_NAME_KO[dmStem], title: dm.title, one_line: dm.one_line, keywords: dm.keywords, weapon: dm.weapon || '', fit: dm.fit, block: dm },
      elements: { bars: bars, total: total, missing: result.elements_missing, missing_names: result.elements_missing.map(function (e) { return elemsInfo[e].name; }), sentences: elementSentences(elements) },
      basis_lines: basisLines, groups: groups, group_bars: groupBars, ten_gods_count: result.ten_gods_count,
      strength_bullets: strength.slice(0, 5), shadow_bullets: shadow.slice(0, 4), career: career,
      daewun: { direction: directionEasy, direction_raw: result.daewun.direction, start_age: result.daewun.start_age, exact: result.daewun.start_age_exact, basis: result.daewun.basis, steps: dwSteps, now: dwNow },
      sewoon: { year: 2027, ganzhi: sw.ganzhi, ganzhi_ko: sw.ganzhi_ko, ten_god: sw.ten_god, branch_ten_god: sw.branch_ten_god,
        stem_easy: swStemEasy, branch_easy: swBranchEasy, twelve_stage: sw.twelve_stage, line: sewoonLine,
        general: C.sewoon_2027.general, monthly: monthly, half1: half1, half2: half2 },
      toc: toc, toc_intro: toc[0] || null, toc_numbered: toc.slice(1),
      category: cat, category_key: categoryKey, concern: concern || '', preview_paragraph: previewParagraph,
      cover_summary: coverSummary, reading_guide: readingGuide, disclaimer: C.disclaimer,
      cta: { price: '5,900원', price_regular: '19,900원', discount: '70% 할인', sale_name: '런칭 기념 특별가', pages: '100쪽',
        label: '100쪽 전체 리포트 받기 (5,900원)',
        note: '입금 계좌: 카카오뱅크 3333-33-2349286 (예금주: 홈앤라이트(김상민)). 계좌이체 입금 후 입금자명·이메일로 신청합니다.',
        bank: '카카오뱅크', account: '3333-33-2349286', holder: '홈앤라이트(김상민)' }
    };
  }

  global.SajuInterpret = { buildReport: buildReport, ELEM_COLORS: ELEM_COLORS, groupCounts: groupCounts, monthly2027: monthly2027, birthLine: birthLine,
    TEN_GOD_EASY: TEN_GOD_EASY, GROUP_EASY: GROUP_EASY, STAGE_EASY: STAGE_EASY };
})(typeof window !== 'undefined' ? window : globalThis);
