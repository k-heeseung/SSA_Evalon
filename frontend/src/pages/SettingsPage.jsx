import { useState } from 'react';
import ChangePasswordModal from '../components/ChangePasswordModal';
import useCurrentUser from '../query/useCurrentUser';

const ROLE_LABEL = {
  SUPER_ADMIN: '최고 관리자',
  MANAGER: '매니저',
  EVALUATOR: '심사위원',
  MEMBER: '지원자',
};

function formatDate(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  return `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getDate()).padStart(2, '0')}`;
}

// 매니저·심사위원·지원자·관리자 공용 '내 계정 설정' 화면.
// 기본 정보를 보여주고, '비밀번호 변경'을 누르면 모달에서 변경한다.
export default function SettingsPage() {
  const { data: user = {} } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const info = [
    { label: '이름', value: user.name || '—' },
    { label: '이메일', value: user.email || '—' },
    { label: '소속', value: user.department || '—' },
    { label: '역할', value: ROLE_LABEL[user.role] || user.role || '—' },
    { label: '비밀번호 마지막 변경일', value: formatDate(user.passwordChangedAt) || '—' },
  ];

  return (
    <div className="ui-page ui-page--narrow">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">내 계정 설정</h1>
      <p className="text-sm text-gray-500 mb-6">계정 정보를 확인하고 비밀번호를 변경할 수 있습니다.</p>

      {savedMsg && (
        <div className="mb-5 flex items-center gap-2 px-4 py-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-700">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {savedMsg}
        </div>
      )}

      {/* 기본 정보 */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">기본 정보</h2>
        <div className="divide-y divide-gray-50">
          {info.map((row) => (
            <div key={row.label} className="flex flex-wrap gap-3 items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0">
              <span className="text-gray-500">{row.label}</span>
              <span className="font-medium text-gray-800">{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 계정 관리 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-700">계정 관리</h2>
        </div>
        <button
          onClick={() => { setSavedMsg(''); setOpen(true); }}
          className="ui-button ui-button--ghost flex items-center gap-3 w-full px-5 py-4 hover:bg-gray-50 transition-colors text-left cursor-pointer"
        >
          <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-medium text-gray-800">비밀번호 변경</span>
            <span className="block text-xs text-gray-500">현재 비밀번호 확인 후 새 비밀번호로 변경</span>
          </span>
          <svg className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {open && (
        <ChangePasswordModal
          onClose={() => setOpen(false)}
          onSuccess={() => { setOpen(false); setSavedMsg('비밀번호가 변경되었습니다.'); }}
        />
      )}
    </div>
  );
}

