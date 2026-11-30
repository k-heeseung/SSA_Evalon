import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';

const ITEMS = [
  { label: '수집 목적', value: '회원 식별, 프로그램 신청·평가 운영' },
  { label: '수집 항목', value: '이름, 이메일, 전화번호, 소속, 학번' },
  { label: '보유 기간', value: '회원 탈퇴 시까지' },
];

// 회원가입 화면의 '개인정보 수집·이용 동의' 안내. 서비스 이용약관 모달(TermsOfServiceModal)과 같은 모양이다.
export default function PrivacyConsentModal({ open, onClose }) {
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
        className="flex max-h-full w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl"
      >
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 id={`${id}-title`} className="text-lg font-bold text-gray-900">개인정보 수집·이용 동의</h2>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-6 text-gray-700">
          <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200">
            {ITEMS.map((item) => (
              <div key={item.label} className="flex gap-4 px-4 py-3">
                <dt className="w-20 flex-shrink-0 font-semibold text-gray-900">{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-gray-600">동의를 거부할 수 있으며, 거부 시 회원가입이 불가합니다.</p>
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
