package com.example.evalhub.dto;

import com.example.evalhub.entity.Role;
import com.example.evalhub.entity.Status;
import com.example.evalhub.entity.User;

import java.time.Instant;

// assignmentCount: 심사 권한이 있는 배정 수, resultAssignmentCount: 결과 조회 권한이 있는 배정 수 (심사위원 목록용)
// passwordChangedAt / passwordChangeDue: 6개월 주기 비밀번호 변경 안내용
public record UserResponse(
        Long id,
        String email,
        Role role,
        Status status,
        String name,
        String phone,
        String department,
        long assignmentCount,
        boolean deleted,
        long resultAssignmentCount,
        Instant passwordChangedAt,
        boolean passwordChangeDue
) {

    public static UserResponse from(User user) {
        return from(user, 0L, 0L);
    }

    public static UserResponse from(User user, long assignmentCount) {
        return from(user, assignmentCount, 0L);
    }

    public static UserResponse from(User user, long assignmentCount, long resultAssignmentCount) {
        return new UserResponse(user.getId(), user.getDisplayEmail(), user.getRole(), user.getStatus(), user.getDisplayName(),
                user.isDeleted() ? null : user.getPhone(), user.isDeleted() ? null : user.getDepartment(), assignmentCount,
                user.isDeleted(), resultAssignmentCount, user.getPasswordChangedAt(),
                !user.isDeleted() && user.isPasswordChangeDue(Instant.now()));
    }
}
