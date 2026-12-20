/* 사이트 설정 — 운명팔자 사주 (무료 맛보기 + 100쪽 리포트 계좌이체 주문) */
window.SAJU_CONFIG = {
  version: '1.1.0',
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
  // 주문서를 받을 운영자 이메일 ([이메일로 바로 보내기] mailto 수신 주소)
  orderEmail: 'sangmin05170@gmail.com',
  // 추후 Google Apps Script / Google Form 웹훅 URL을 여기에 꽂으면 주문서가 자동 접수된다.
  // 비어 있으면 화면 표시 + 주문서 복사 + 이메일(mailto)로 보내기만 한다. (주문서에는 개인정보가 들어가므로 비공개 URL을 쓸 것)
  orderWebhookUrl: '',
  // 선택: 정식 오픈 후 결제 링크(토스페이먼츠 등)를 붙이면 여기에 URL을 넣는다.
  checkoutUrl: '',
  supportEmail: 'sangmin05170@gmail.com'
};
