package ssafy.E207.domain.user.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.E207.domain.user.exception.InvalidNicknamePolicyException;
import ssafy.E207.domain.user.repository.UserRepository;

import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;

    /**
     * 닉네임 정책: 1~10자, 한글/영문/숫자만 허용
     */
    private static final Pattern NICKNAME_PATTERN = Pattern.compile("^[a-zA-Z0-9가-힣]+$");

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
