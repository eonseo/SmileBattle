package ssafy.E207.domain.game.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.E207.domain.auth.entity.User;
import ssafy.E207.domain.game.dto.request.ReportRequest;
import ssafy.E207.domain.game.dto.response.ReportResponse;
import ssafy.E207.domain.game.entity.Report;
import ssafy.E207.domain.game.exception.InvalidReportReasonException;
import ssafy.E207.domain.game.exception.ReportTargetNotFoundException;
import ssafy.E207.domain.game.repository.ReportRepository;
import ssafy.E207.domain.user.repository.UserRepository;
import ssafy.E207.global.common.enums.ReportReason;

import java.util.UUID;

/**
 * 신고 관련 비즈니스 로직을 처리하는 서비스.
 */
@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;

    /**
     * 신고를 접수한다.
     *
     * @param reporterId 신고자 ID
     * @param request    신고 요청 정보
     * @return 생성된 신고 응답
     */
    @Transactional
    public ReportResponse createReport(UUID reporterId, ReportRequest request) {
        // 요청 데이터 유효성 검증
        validateRequest(request);

        // 신고 대상 사용자 존재 여부 확인
        User targetUser = userRepository.findByNickname(request.targetNickname())
            .orElseThrow(ReportTargetNotFoundException::notFound);

        // 신고 엔티티 생성 및 저장
        Report report = Report.builder()
            .reporterId(reporterId)
            .targetId(targetUser.getId())
            .targetNickname(request.targetNickname())
            .reason(request.reason())
            .detail(request.detail())
            .build();

        Report savedReport = reportRepository.save(report);

        return ReportResponse.from(savedReport);
    }

    /**
     * 신고 요청 데이터 유효성을 검증한다.
     */
    private void validateRequest(ReportRequest request) {
        // 신고 대상 닉네임 필수
        if (request.targetNickname() == null || request.targetNickname().isBlank()) {
            throw InvalidReportReasonException.targetNicknameRequired();
        }

        // 신고 사유 필수
        if (request.reason() == null) {
            throw InvalidReportReasonException.reasonRequired();
        }

        // 기타 사유인 경우 상세 내용 필수
        if (request.reason() == ReportReason.OTHER) {
            if (request.detail() == null || request.detail().isBlank()) {
                throw InvalidReportReasonException.detailRequired();
            }
        }

        // 상세 내용 길이 제한 (500자)
        if (request.detail() != null && request.detail().length() > 500) {
            throw InvalidReportReasonException.detailTooLong();
        }
    }
}
