package ssafy.E207.domain.game.dto.request;

import ssafy.E207.global.common.enums.ReportReason;

/*
신고 요청 DTO
*/

public record ReportRequest(
    String targetNickname, // 신고 대상자 닉네임
    ReportReason reason, // 신고 사유
    String detail // 상세 내용(최대 500자, reason 이 OTHER 인 경우 필수)
) {
}
