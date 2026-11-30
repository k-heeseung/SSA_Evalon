package com.example.evalhub.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.ACTIVE;

    @Column
    private String name;

    // 숫자만 남긴 정규화 형태로 저장한다. (PhoneNumbers.normalize)
    @Column
    private String phone;

    @Column
    private String department;

    @Column(columnDefinition = "timestamp with time zone")
    private java.time.Instant deletedAt;

    // 비밀번호를 마지막으로 정한 시각. 6개월이 지나면 변경 안내를 띄운다. (V29)
    @Column(nullable = false, columnDefinition = "timestamp with time zone")
    private java.time.Instant passwordChangedAt = java.time.Instant.now();

    // '다음에 변경하기'를 누른 뒤 안내를 다시 띄우지 않을 기한.
    @Column(columnDefinition = "timestamp with time zone")
    private java.time.Instant passwordReminderDeferredUntil;

    public static final java.time.Period PASSWORD_CHANGE_INTERVAL = java.time.Period.ofMonths(6);
    public static final java.time.Duration PASSWORD_REMINDER_DEFER = java.time.Duration.ofDays(30);

    // 마지막 변경 후 6개월이 지났고, 미뤄 둔 기한도 지났으면 안내 대상이다.
    public boolean isPasswordChangeDue(java.time.Instant now) {
        java.time.Instant dueAt = passwordChangedAt.atZone(java.time.ZoneId.of("Asia/Seoul"))
                .plus(PASSWORD_CHANGE_INTERVAL).toInstant();
        if (now.isBefore(dueAt)) return false;
        return passwordReminderDeferredUntil == null || !now.isBefore(passwordReminderDeferredUntil);
    }

    public void deferPasswordReminder(java.time.Instant now) {
        passwordReminderDeferredUntil = now.plus(PASSWORD_REMINDER_DEFER);
    }

    public boolean isDeleted() { return deletedAt != null; }

    public String getDisplayName() { return isDeleted() ? "삭제된 심사위원" : name; }

    public String getDisplayEmail() { return isDeleted() ? "" : email; }

    public void deleteEvaluatorAccount() {
        if (role != Role.EVALUATOR) throw new IllegalStateException("Only evaluator accounts can be soft-deleted.");
        if (deletedAt == null) deletedAt = java.time.Instant.now();
        status = Status.INACTIVE;
        // users.email은 unique라, 원래 주소를 비워 두어야 같은 이메일로 계정을 다시 만들 수 있다.
        // V26 마이그레이션과 같은 형식을 유지한다.
        email = deletedEmail(id);
    }

    public static String deletedEmail(Long id) {
        return "deleted-" + id + "@deleted.invalid";
    }

    public User(String email, String password, Role role) {
        this.email = email;
        this.password = password;
        this.role = role;
    }

    public User(String email, String password, Role role, String name, String department) {
        this(email, password, role, name, null, department);
    }

    public User(String email, String password, Role role, String name, String phone, String department) {
        this(email, password, role);
        this.name = name;
        this.phone = phone;
        this.department = department;
    }

    public void changeStatus(Status status) {
        this.status = status;
    }

    public void changePassword(String encodedPassword) {
        this.password = encodedPassword;
        this.passwordChangedAt = java.time.Instant.now();
        this.passwordReminderDeferredUntil = null;
    }
}
