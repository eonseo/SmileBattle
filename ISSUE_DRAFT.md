# [Bug] 회원 탈퇴 시 500 에러 (FK 제약조건 위반) 해결

## 🐛 버그 현상
회원 탈퇴(Withdraw) 시 `500 Internal Server Error`가 발생하며 탈퇴가 진행되지 않습니다.
로그 분석 결과 `java.sql.SQLIntegrityConstraintViolationException`이 확인되었습니다.

## � 원인 분석
- `users` 테이블의 데이터 삭제 시, 해당 유저를 참조하는 다른 테이블(`room`, `battle_records` 등)의 Foreign Key 제약 조건이 위배되어 발생함.
- 현재 로직: `userRepository.delete(user)` (Physical Delete) 사용 중.

## 🎯 해결 방안 (제안)
상대방의 전적 기록(`battle_records`)을 보존하기 위해 **유저 데이터를 완전히 삭제하지 않고 익명화(Anonymization)** 처리하는 방식으로 변경하고자 합니다.

1. **익명화 처리**: 닉네임을 식별 불가능한 값(예: `(알수없음)_UUID`)으로 변경.
2. **참조 정리**:
    - 진행 중인 게임 방의 방장(Host)이거나 공격자(Attacker)인 경우 `NULL` 처리.
    - 방 참여 기록(`room_participant`)은 삭제하여 방에서 퇴장 처리.
3. **좀비 방 방지**: 탈퇴 시 운영 중인 방이 있다면 **방장 위임** 또는 **방 폭파** 로직(`RoomService.handleUserExit`)을 연동.

## ✅ 할 일 (Action Items)
- [ ] `User` 엔티티에 익명화 메서드(`withdraw`) 구현
- [ ] `RoomRepository`에 Host/Attacker Null 처리 쿼리 추가
- [ ] `AuthService.deleteUser` 로직을 Physical Delete -> Logic Delete(Anonymize)로 변경
- [ ] `RoomService.handleUserExit` 연동하여 정상 퇴장 처리 보장
