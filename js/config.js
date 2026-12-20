/* 사이트 설정 — 운명팔자 사주 (무료 맛보기 + 100쪽 리포트 계좌이체 주문) */
window.SAJU_CONFIG = {
  version: '1.2.0',
  // 익명 클릭 카운터 (abacus.jasoncameron.dev, CORS 허용 · 개인정보 미포함)
  counterBase: 'https://abacus.jasoncameron.dev',
  ns: 'saju-mvp-2026',
  keys: { preview: 'preview', buyClick: 'buy_click' },
  // 2026-12-19 구축·테스트·리뉴얼 검수 중 누적된 카운터 기준값 (검증 기간 순증 = 전체 - 기준값)
  baseline: { preview: 10, buy_click: 6 },
  // 가격표 — 정가 19,900원 → 런칭 기념 특별가 5,900원 (70% 할인)
  price: {
    regular: '19,900원',
    sale: '5,900원',
    discountLabel: '70% 할인',
    saleName: '런칭 기념 특별가'
  },
  // 계좌이체 입금 계좌 (주문 모달 입금 안내 카드에 표시)
  bankTransfer: {
    bankName: '카카오뱅크',
    accountNumber: '3333-33-2349286',
    accountHolder: '홈앤라이트(김상민)'
  },
  // 주문서를 받을 운영자 이메일 ([이메일로 바로 보내기] mailto 수신 주소 · 보조 수단)
  orderEmail: 'sangmin05170@gmail.com',
  // 구글 폼 자동 접수 — 주문 모달에서 [주문 접수하기]를 누르면 아래 formResponse로 entry.* 값을
  // 백그라운드(mode:'no-cors')로 전송해 운영자 구글 폼 응답에 주문이 자동 저장된다.
  // entry.* 값은 2026-12-20 viewform(FB_PUBLIC_LOAD_DATA_)에서 추출한 실제 필드 ID다.
  // '고민'(entry.1851487341)은 접수 시트·요약에 넣지 않기로 해서 전송하지 않는다.
  orderForm: {
    formId: '1uqFAdA8E8jp6ZXEtwxN3GRllLeqy8ovzWWsccw_KJ-I',
    viewUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSclMgbPffQ8ckEwQ_nEKgYSj7AMVr8FX6iF7VDqvjwcpWWrxg/viewform',
    actionUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSclMgbPffQ8ckEwQ_nEKgYSj7AMVr8FX6iF7VDqvjwcpWWrxg/formResponse',
    entries: {
      orderNo: 'entry.490091',       // 접수번호
      depositor: 'entry.1912073535', // 입금자명
      email: 'entry.122108741',      // 이메일
      birthDate: 'entry.175129575',  // 생년월일
      calendar: 'entry.594026852',   // 양음력
      birthTime: 'entry.800367142',  // 출생시간
      gender: 'entry.1920428630',    // 성별
      region: 'entry.287116582'      // 출생지역
    }
  },
  // 선택: 정식 오픈 후 결제 링크(토스페이먼츠 등)를 붙이면 여기에 URL을 넣는다.
  checkoutUrl: '',
  supportEmail: 'sangmin05170@gmail.com'
};
