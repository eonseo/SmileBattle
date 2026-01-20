package ssafy.E207.domain.auth.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;
import ssafy.E207.domain.auth.dto.request.OAuthLoginRequest;
import ssafy.E207.domain.auth.dto.response.AuthTokenResponse;
import ssafy.E207.global.common.enums.OAuthProvider;
import ssafy.E207.global.common.template.ResTemplate;
import ssafy.E207.global.config.social.GoogleProperties;
import ssafy.E207.global.config.social.KakaoProperties;
import ssafy.E207.global.config.social.NaverProperties;
import ssafy.E207.domain.auth.service.AuthService;
import ssafy.E207.global.jwt.JwtCookieProvider;

import java.util.Objects;

import static org.springframework.http.HttpHeaders.LOCATION;
import static org.springframework.http.HttpHeaders.SET_COOKIE;

/**
 * 프론트 없이도 소셜 로그인 플로우를 브라우저로 테스트할 수 있게 해주는 컨트롤러입니다.
 *
 * <p>
 * 1) /auth/test/{provider}/start 로 접속 -> 각 provider authorize URL로 리다이렉트
 * 2) 소셜 로그인 성공 -> provider가 redirect_uri로 code 전달
 * 3) /auth/test/{provider}/callback 이 code를 받아서 기존 /auth/login 로직(AuthService#login)을 호출
 * </p>
 *
 * <p>
 * 주의: redirect_uri는 각 소셜 콘솔에 반드시 등록되어 있어야 합니다.
 * </p>
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/auth/test")
public class AuthTestController {

    private final AuthService authService;
    private final JwtCookieProvider jwtCookieProvider;

    private final KakaoProperties kakaoProperties;
    private final NaverProperties naverProperties;
    private final GoogleProperties googleProperties;

    @GetMapping("/{provider}/start")
    public ResponseEntity<Void> start(@PathVariable OAuthProvider provider, HttpServletRequest httpRequest) {
        // provider는 redirect_uri에 포함되어야 최종 콜백(auth-callback.html)에서 다시 확인 가능
        String redirectUri = buildAbsoluteRedirectUri(httpRequest, provider);

        String authorizeUrl = switch (provider) {
            case KAKAO -> UriComponentsBuilder
                    .fromUriString("https://kauth.kakao.com/oauth/authorize")
                    .queryParam("response_type", "code")
                    .queryParam("client_id", kakaoProperties.getClientId())
                    .queryParam("redirect_uri", redirectUri)
                    .build(true)
                    .toUriString();
            case NAVER -> UriComponentsBuilder
                    .fromUriString("https://nid.naver.com/oauth2.0/authorize")
                    .queryParam("response_type", "code")
                    .queryParam("client_id", naverProperties.getClientId())
                    .queryParam("redirect_uri", redirectUri)
                    .queryParam("state", "E207")
                    .build(true)
                    .toUriString();
            case GOOGLE -> UriComponentsBuilder
                    .fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                    .queryParam("response_type", "code")
                    .queryParam("client_id", googleProperties.getClientId())
                    .queryParam("redirect_uri", redirectUri)
                    .queryParam("scope", "openid email profile")
                    .queryParam("access_type", "offline")
                    .queryParam("prompt", "consent")
                    .build(true)
                    .toUriString();
        };

        return ResponseEntity.status(HttpStatus.FOUND)
                .header(LOCATION, authorizeUrl)
                .build();
    }

    @GetMapping("/{provider}/callback")
    public ResponseEntity<ResTemplate<?>> callback(
            @PathVariable OAuthProvider provider,
            @Valid @RequestParam("code") String code,
            @RequestParam(value = "state", required = false) String state,
            @RequestParam(value = "error", required = false) String error,
            @RequestParam(value = "error_description", required = false) String errorDescription
    ) {
        if (error != null) {
            String message = "소셜 로그인 실패: " + error + (errorDescription != null ? (" (" + errorDescription + ")") : "");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ResTemplate.error(HttpStatus.BAD_REQUEST, message));
        }

        // 네이버는 state 검증이 원칙이지만, 여기선 간단히만 체크
        if (provider == OAuthProvider.NAVER && state != null && !Objects.equals(state, "E207")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ResTemplate.error(HttpStatus.BAD_REQUEST, "state 값이 올바르지 않습니다."));
        }

        String redirectUri = getRedirectUri(provider);

        OAuthLoginRequest request = new OAuthLoginRequest(provider, code, redirectUri);
        AuthTokenResponse tokens = authService.login(request);

        ResponseCookie refreshCookie = jwtCookieProvider.createRefreshTokenCookie(tokens.refreshToken());

        return ResponseEntity.status(HttpStatus.OK)
                .header(SET_COOKIE, jwtCookieProvider.asHeader(refreshCookie))
                .body(new ResTemplate<>(HttpStatus.OK, "소셜 로그인 테스트 성공", tokens));
    }

    private String buildAbsoluteRedirectUri(HttpServletRequest request, OAuthProvider provider) {
        String host = request.getHeader("Host");
        String scheme = request.getScheme();
        if (host == null || host.isBlank()) {
            host = "localhost:8080";
        }
        // redirect_uri 자체에 provider를 포함(이 값이 카카오 콘솔에 정확히 등록돼 있어야 함)
        return scheme + "://" + host + "/auth-callback.html?provider=" + provider.name();
    }

    private String getRedirectUri(OAuthProvider provider) {
        return switch (provider) {
            case KAKAO -> kakaoProperties.getRedirectUri();
            case NAVER -> naverProperties.getRedirectUri();
            case GOOGLE -> googleProperties.getRedirectUri();
        };
    }
}
