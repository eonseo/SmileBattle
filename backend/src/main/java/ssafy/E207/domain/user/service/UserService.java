package ssafy.E207.domain.user.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.E207.domain.auth.entity.User;
import ssafy.E207.domain.auth.exception.DuplicateNicknameException;
import ssafy.E207.domain.user.dto.request.UpdateUserInfoRequest;
import ssafy.E207.domain.user.dto.response.MyInfoResponse;
import ssafy.E207.domain.user.dto.response.UserChangeResponse;
import ssafy.E207.domain.user.exception.EmptyUpdateRequestException;
import ssafy.E207.domain.user.exception.InvalidNicknamePolicyException;
import ssafy.E207.domain.user.repository.BattleRecordRepository;
import ssafy.E207.domain.user.repository.UserRepository;
import ssafy.E207.global.common.enums.BattleResult;
import ssafy.E207.global.error.exception.NotFoundUserException;

import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final BattleRecordRepository battleRecordRepository;

    //닉네임 정책: 1~10자, 한글/영문/숫자만 허용
    private static final Pattern NICKNAME_PATTERN = Pattern.compile("^[a-zA-Z0-9가-힣]+$");

    /**
     * [API] 내 정보 조회
     */
    @Transactional(readOnly = true)
    public MyInfoResponse getMyInfo(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(NotFoundUserException::notFound);

        List<BattleResult> recent = battleRecordRepository.findRecentResults(userId, PageRequest.of(0, 5));
        List<String> recentResults = recent.stream().map(Enum::name).toList();

        return new MyInfoResponse(
                user.getId(),
                user.getNickname(),
                user.getProfileImage(),
                user.isMarketing(),
                user.getTotalGames(),
                user.getTotalWins(),
                user.getTotalDraws(),
                user.getTotalLosses(),
                user.getCurrentWinStreak(),
                user.getMaxWinStreak(),
                recentResults
        );
    }

    @Transactional
    public void changeMarketing(UUID userId, boolean isMarketing) {
        User user = userRepository.findById(userId)
                .orElseThrow(NotFoundUserException::notFound);
        user.updateMarketing(isMarketing);
        userRepository.save(user);
    }


    @Transactional
    public UserChangeResponse changeUserInfo(UUID userId, UpdateUserInfoRequest request) {
        if (request == null || (request.nickname() == null && request.isMarketing() == null)) {
            throw EmptyUpdateRequestException.empty();
        }

        User user = userRepository.findById(userId)
                .orElseThrow(NotFoundUserException::notFound);

        // nickname 변경 (optional)
        if (request.nickname() != null) {
            String newNickname = request.nickname().trim();
            validateNicknameFormatOrThrow(newNickname);

            // 동일 닉네임으로 변경 요청은 무시(정상 처리)
            if (!newNickname.equals(user.getNickname())) {
                if (userRepository.existsByNickname(newNickname)) {
                    throw DuplicateNicknameException.duplicateNickname();
                }
                user.updateNickname(newNickname);
            }
        }

        // marketing 변경 (optional)
        if (request.isMarketing() != null) {
            user.updateMarketing(request.isMarketing());
        }

        User saved = userRepository.save(user);
        return UserChangeResponse.from(saved);
    }

    /**
     * [API] 프로필 이미지 확인 및 저장 (로그인 유저용)
     *
     * MinIO에 파일이 존재하는지 확인 후 DB에 저장
     */
    @Transactional
    public String confirmProfileImage(UUID userId, String objectKey) {
        User user = userRepository.findById(userId)
                .orElseThrow(NotFoundUserException::notFound);

        user.updateProfileImage(objectKey);
        userRepository.save(user);

        return objectKey;
    }

    /******* 메서드 ********/
    public boolean isValidNickname(String nickname) {
        if (nickname == null) return false;
        String v = nickname.trim();
        if (v.isBlank()) return false;
        if (v.length() > 10) return false;
        return NICKNAME_PATTERN.matcher(v).matches();
    }

    public boolean isNicknameTaken(String nickname) {
        if (nickname == null) return false;
        return userRepository.existsByNickname(nickname.trim());
    }

    public void validateNicknameFormatOrThrow(String nickname) {
        if (nickname == null || nickname.trim().isBlank()) {
            throw InvalidNicknamePolicyException.invalidChars();
        }
        String v = nickname.trim();
        if (v.length() > 10) {
            throw InvalidNicknamePolicyException.tooLong();
        }
        if (!NICKNAME_PATTERN.matcher(v).matches()) {
            throw InvalidNicknamePolicyException.invalidChars();
        }
    }
}
