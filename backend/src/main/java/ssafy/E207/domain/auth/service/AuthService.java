package ssafy.E207.domain.auth.service;

import ssafy.E207.domain.auth.dto.request.OAuthLoginRequest;
import ssafy.E207.domain.auth.dto.request.SignUpRequest;
import ssafy.E207.domain.auth.dto.response.AuthTokenResponse;

import java.util.UUID;

/**
 * 간단한 AuthService 인터페이스 - 컴파일용 스텁 메서드 시그니처만 정의합니다.
 * 실제 구현은 이후에 제공되어야 합니다.
 */
public interface AuthService {
    AuthTokenResponse login(OAuthLoginRequest request);
    AuthTokenResponse signUp(SignUpRequest request);
    void logout(UUID userId);
    void deleteUser(UUID userId);
    AuthTokenResponse refresh(String refreshToken);
}

