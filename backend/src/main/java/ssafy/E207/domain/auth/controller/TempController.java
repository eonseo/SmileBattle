package ssafy.E207.domain.auth.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.auth.dto.request.OAuthLoginRequest;
import ssafy.E207.domain.auth.dto.request.SignUpRequest;
import ssafy.E207.domain.auth.dto.response.AuthTokenResponse;
import ssafy.E207.domain.auth.entity.User;
import ssafy.E207.domain.auth.repository.UserRepository;
import ssafy.E207.domain.auth.service.AuthService;
import ssafy.E207.global.common.enums.OAuthProvider;
import ssafy.E207.global.common.template.ResTemplate;
import ssafy.E207.global.jwt.JwtCookieProvider;

// OAuth2 로그인 불가로 인해
// 임시 유저 생성 및 로그인 해줌

@RestController
@RequiredArgsConstructor
@RequestMapping("/temp")
public class TempController {
	private final AuthService authService;
	private final JwtCookieProvider jwtCookieProvider;
	private final UserRepository userRepository;

	@PostMapping("/regist")
	public ResponseEntity<?> signUp() {
		SignUpRequest request = new SignUpRequest("registerToken", "hong gildong", true);
		SignUpRequest request2 = new SignUpRequest("registerToken2", "hong gildong2", true);
		User user1 = User.builder()
			.oauthId("h1")
			.oauthProvider(OAuthProvider.KAKAO)
			.nickname("hong gildong")
			.isMarketing(true)
			.build();
		User user2 = User.builder()
			.oauthId("h2")
			.oauthProvider(OAuthProvider.KAKAO)
			.nickname("hong gildong2")
			.isMarketing(true)
			.build();
		User savedUser = userRepository.save(user1);
		User savedUser2 = userRepository.save(user2);
		return ResponseEntity.ok().build();
	}

	@PostMapping("/login1")
	public ResponseEntity<ResTemplate<?>> login1() {
		AuthTokenResponse tokens = authService.issueTokens(userRepository.findByNickname("hong gildong").get());

		HttpStatus status = HttpStatus.OK;
		return ResponseEntity.status(status)
			.body(new ResTemplate<>(status, "로그인 성공", tokens));
	}

	@PostMapping("/login2")
	public ResponseEntity<ResTemplate<?>> login2() {
		AuthTokenResponse tokens = authService.issueTokens(userRepository.findByNickname("hong gildong2").get());

		HttpStatus status = HttpStatus.OK;
		return ResponseEntity.status(status)
			.body(new ResTemplate<>(status, "로그인 성공", tokens));
	}
}
