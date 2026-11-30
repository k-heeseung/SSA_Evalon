import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deferPasswordReminder } from '../api/auth';
import { queryKeys } from '../query/keys';
import ChangePasswordModal from './ChangePasswordModal';

// 6개월 주기 비밀번호 변경 안내.
// 서버가 /api/auth/me의 passwordChangeDue로 대상 여부를 알려 주고, '다음에 변경하기'는 서버에 30일 미룬 기한을 저장한다.
// 강제가 아닌 안내라서, 변경하지 않아도 서비스는 그대로 쓸 수 있다.
export default function PasswordChangeReminder({ user }) {
  const id = useId();
  const queryClient = useQueryClient();
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState('');

  const defer = useMutation({
    mutationFn: deferPasswordReminder,
    meta: { skipInvalidation: true },
    onSuccess: ({ data }) => queryClient.setQueryData(queryKeys.currentUser, data),
    onError: () => setError('잠시 후 다시 시도해주세요.'),
  });

  if (!user?.passwordChangeDue) return null;

  if (changing) {
    return (
      <ChangePasswordModal
        onClose={() => setChanging(false)}
        onSuccess={() => {
          setChanging(false);
          queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
        }}
      />
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-[1px]">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-message`}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 id={`${id}-title`} className="text-lg font-bold text-gray-900">비밀번호를 변경해 주세요</h2>
        <p id={`${id}-message`} className="mt-1.5 text-sm leading-6 text-gray-600">
          비밀번호를 변경한 지 6개월이 지났습니다.
          <br />
          개인정보 보호를 위해 비밀번호를 변경해 주세요.
        </p>
        <p className="mt-2 text-xs text-gray-500">'다음에 변경하기'를 누르면 30일 뒤에 다시 안내합니다.</p>
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <button
            type="button"
            autoFocus
            onClick={() => setChanging(true)}
            className="ui-button ui-button--primary flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
          >
            비밀번호 변경
          </button>
          <button
            type="button"
            disabled={defer.isPending}
            onClick={() => { setError(''); defer.mutate(); }}
            className="ui-button ui-button--ghost flex-1 rounded-lg border border-gray-200 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
          >
            다음에 변경하기
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
