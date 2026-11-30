import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { changePassword } from '../api/auth';

// 비밀번호 변경 모달. 내 계정 설정 화면과 6개월 변경 안내(PasswordChangeReminder)에서 함께 쓴다.
export default function ChangePasswordModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');

  const set = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setError('');
  };

  const mutation = useMutation({
    mutationFn: () => changePassword({ currentPassword: form.current, newPassword: form.next }),
    onSuccess,
    onError: (err) => {
      const status = err.response?.status;
      // 길이·일치·동일 여부는 아래에서 선검증하므로, 서버 400은 사실상 '현재 비밀번호 불일치'다.
      if (status === 400) {
        setError('현재 비밀번호가 올바르지 않습니다.');
      } else if (status === 401) {
        setError('로그인이 만료되었습니다. 다시 로그인해주세요.');
      } else {
        setError('비밀번호를 변경하지 못했습니다. 잠시 후 다시 시도해주세요.');
      }
    },
  });

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.current || !form.next || !form.confirm) {
      setError('모든 항목을 입력해주세요.');
      return;
    }
    if (form.next.length < 8) {
      setError('새 비밀번호는 8자 이상이어야 합니다.');
      return;
    }
    if (form.next !== form.confirm) {
      setError('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    if (form.next === form.current) {
      setError('새 비밀번호가 기존 비밀번호와 동일합니다.');
      return;
    }
    mutation.mutate();
  };

  const inputClass =
    'w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-xl shadow-xl p-6 space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto"
      >
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <h2 className="text-base font-bold text-gray-900">비밀번호 변경</h2>
          <button type="button" onClick={onClose} className="ui-button ui-button--ghost text-gray-500 hover:text-gray-600 cursor-pointer">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">현재 비밀번호</label>
          <input type="password" value={form.current} onChange={set('current')} autoComplete="current-password" className={'ui-input ' + (inputClass)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">새 비밀번호 <span className="text-gray-500 font-normal">· 8자 이상</span></label>
          <input type="password" value={form.next} onChange={set('next')} autoComplete="new-password" className={'ui-input ' + (inputClass)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">새 비밀번호 확인</label>
          <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" className={'ui-input ' + (inputClass)} />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="ui-button ui-button--ghost px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="ui-button ui-button--primary px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {mutation.isPending ? '변경 중...' : '변경'}
          </button>
        </div>
      </form>
    </div>
  );
}
