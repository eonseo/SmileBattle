package ssafy.E207.domain.user.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.E207.domain.auth.entity.User;
import ssafy.E207.domain.user.dto.response.MyInfoResponse;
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
    public void changeProfileImage(UUID userId, String profileImageUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(NotFoundUserException::notFound);
        user.updateProfileImage(profileImageUrl);
        userRepository.save(user);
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
