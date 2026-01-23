package ssafy.E207.domain.match.config;

import java.util.UUID;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ssafy.E207.global.jwt.JwtTokenProvider;
import ssafy.E207.global.jwt.UserPrincipal;

@Slf4j
@Component
@RequiredArgsConstructor

// WebSocket coonect시 토큰 유효성 검증
public class StompJwtInterceptor implements ChannelInterceptor {
	private final JwtTokenProvider jwtTokenProvider;

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		final StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message.getHeaders(),
			StompHeaderAccessor.class);

		if (accessor.getCommand() == StompCommand.CONNECT) {
			log.info("connect요청시 토큰 유효성 검증 시작");
			String bearerToken = accessor.getFirstNativeHeader("Authorization");
			String token = bearerToken.substring(7); // Bearer 뺌
			Claims claims = jwtTokenProvider.parseClaims(token);

			// 웹소켓 세션에 유저 정보 저장
			UserPrincipal principal = new UserPrincipal(UUID.fromString(claims.getSubject()));
			UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
				principal,
				null,
				principal.getAuthorities());
			//authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
			accessor.setUser(authentication);
			log.info("user: {}", accessor.getUser().getName());
		}
		return message;
	}
}
