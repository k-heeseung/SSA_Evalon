-- 6개월 주기 비밀번호 변경 안내.
-- password_changed_at: 마지막으로 비밀번호를 정한 시각. 기존 계정은 기록이 없으므로 이 마이그레이션이 적용된 시각부터 센다.
-- password_reminder_deferred_until: '다음에 변경하기'를 누른 뒤 안내를 다시 띄우지 않을 기한.
alter table users
    add column password_changed_at timestamp with time zone not null default current_timestamp,
    add column password_reminder_deferred_until timestamp with time zone;
