import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';

const ARTICLES = [
  {
    title: '제1조 (목적)',
    body: '이 약관은 성균관대학교 AI중심대학사업단(이하 "사업단")이 운영하는 평가ON(evalon.skku.edu, 이하 "서비스")의 이용 조건 및 절차, 사업단과 회원의 권리·의무를 정함을 목적으로 합니다.',
  },
  {
    title: '제2조 (정의)',
    items: [
      '"회원"이란 이 약관에 동의하고 가입하여 서비스를 이용하는 자를 말합니다.',
      '"프로그램"이란 사업단이 서비스를 통해 모집·운영하는 교육, 경진대회, 지원사업 등을 말합니다.',
      '"제출물"이란 회원이 프로그램 신청 시 서비스에 등록하는 신청서, 첨부파일 등 일체의 자료를 말합니다.',
    ],
  },
  {
    title: '제3조 (약관의 효력 및 변경)',
    items: [
      '이 약관은 서비스 화면에 게시함으로써 효력이 발생합니다.',
      '사업단은 관련 법령을 위반하지 않는 범위에서 약관을 변경할 수 있으며, 변경 시 시행일 7일 전부터 서비스 화면에 공지합니다.',
      '회원은 변경된 약관에 동의하지 않을 경우 탈퇴할 수 있습니다.',
    ],
  },
  {
    title: '제4조 (회원가입 및 계정 관리)',
    items: [
      '회원가입은 이 약관과 개인정보 수집·이용에 동의하고 가입 신청을 하면 성립합니다.',
      '타인의 정보를 도용하거나 허위 정보를 기재한 경우 사업단은 가입을 거절하거나 이용을 제한할 수 있습니다.',
      '회원은 자신의 계정과 비밀번호를 관리할 책임이 있으며, 이를 타인에게 양도하거나 대여할 수 없습니다.',
    ],
  },
  {
    title: '제5조 (서비스의 내용)',
    body: '사업단은 다음 서비스를 제공합니다.',
    items: [
      '프로그램 안내 및 신청 접수',
      '제출물 관리 및 평가 진행',
      '평가 결과 안내',
      '프로그램 관련 알림(선택 동의한 회원에 한함)',
    ],
  },
  {
    title: '제6조 (서비스의 변경 및 중단)',
    body: '사업단은 시스템 점검, 장애, 프로그램 운영상 필요가 있는 경우 서비스의 전부 또는 일부를 변경하거나 일시 중단할 수 있으며, 가능한 경우 사전에 공지합니다.',
  },
  {
    title: '제7조 (회원의 의무)',
    body: '회원은 다음 행위를 해서는 안 됩니다.',
    items: [
      '허위 내용의 신청 또는 타인의 저작물을 무단으로 사용한 제출물 등록',
      '서비스의 정상적인 운영을 방해하는 행위(비정상적 접근, 악성코드 업로드 등)',
      '다른 회원 또는 평가자의 정보를 무단으로 수집·이용하는 행위',
      '기타 관련 법령에 위반되는 행위',
    ],
  },
  {
    title: '제8조 (제출물의 권리)',
    items: [
      '제출물의 권리는 회원에게 있습니다.',
      '사업단은 제출물을 해당 프로그램의 심사·평가·운영 목적으로만 이용하며, 회원의 동의 없이 그 외의 목적으로 이용하거나 외부에 공개하지 않습니다.',
      '제출물의 보관 기간 및 파기는 개인정보처리방침에서 정한 바에 따릅니다.',
    ],
  },
  {
    title: '제9조 (평가 결과)',
    body: '평가 기준·절차 및 결과에 대한 이의 제기는 각 프로그램 공고에서 정한 바에 따릅니다.',
  },
  {
    title: '제10조 (이용 제한)',
    body: '사업단은 회원이 제7조를 위반한 경우 사전 통지 후 서비스 이용을 제한하거나 해당 프로그램 신청을 무효로 할 수 있습니다. 다만 긴급한 경우 사후에 통지할 수 있습니다.',
  },
  {
    title: '제11조 (회원 탈퇴)',
    body: '회원은 언제든지 서비스 내 탈퇴 기능을 통해 탈퇴할 수 있으며, 탈퇴 시 회원정보는 개인정보처리방침에 따라 즉시 파기됩니다.',
  },
  {
    title: '제12조 (개인정보 보호)',
    body: '사업단은 회원의 개인정보를 관련 법령 및 개인정보처리방침에 따라 보호합니다.',
  },
  {
    title: '제13조 (책임의 제한)',
    body: '사업단은 천재지변, 회원의 귀책사유 등 사업단의 고의 또는 과실 없이 발생한 손해에 대하여 책임을 지지 않습니다.',
  },
  {
    title: '제14조 (문의처)',
    body: '서비스 이용 관련 문의: 성균관대학교 AI중심대학사업단 최규성 / cks612@skku.edu',
  },
  {
    title: '부칙',
    body: '이 약관은 [2026년 12월 01일]부터 시행합니다.',
  },
];

export default function TermsOfServiceModal({ open, onClose }) {
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6 backdrop-blur-[1px]"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        className="flex max-h-full w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl"
      >
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 id={`${id}-title`} className="text-lg font-bold text-gray-900">평가ON 서비스 이용약관</h2>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm leading-6 text-gray-700">
          {ARTICLES.map((article) => (
            <section key={article.title}>
              <h3 className="font-semibold text-gray-900">{article.title}</h3>
              {article.body && <p className="mt-1">{article.body}</p>}
              {article.items && (
                <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                  {article.items.map((item) => <li key={item}>{item}</li>)}
                </ol>
              )}
            </section>
          ))}
        </div>
        <div className="border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="ui-button ui-button--primary w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
