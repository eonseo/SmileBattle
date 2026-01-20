package ssafy.E207.domain.websocket.config;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ssafy.E207.global.jwt.CustomUserDetails;
import ssafy.E207.global.jwt.JwtTokenProvider;

@Slf4j
@Component
@RequiredArgsConstructor
public class StompHandler implements ChannelInterceptor {
	@Value("${jwt.secretKey}")
	private String secretKey;
	private final JwtTokenProvider jwtTokenProvider;

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		final StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message.getHeaders(), StompHeaderAccessor.class);

		if (accessor.getCommand() == StompCommand.CONNECT) {
			log.info("connect요청시 토큰 유효성 검증");
			String bearerToken = accessor.getFirstNativeHeader("Authorization");
			String token = bearerToken.substring(7); // Bearer 뺌

			Claims claims = Jwts.parserBuilder()
				.setSigningKey(secretKey)
				.build()
				.parseClaimsJws(token)
				.getBody();
			log.info("토큰 검증 완료");

			//Authentication객체 생성
			Long id = Long.valueOf(claims.getSubject());
			String email = claims.get("email", String.class);
			List<GrantedAuthority> authorities = new ArrayList<>();
			authorities.add(new SimpleGrantedAuthority("ROLE_"+claims.get("role")));

			CustomUserDetails customUserDetails = new CustomUserDetails(id, email, authorities);
			Authentication authentication = new UsernamePasswordAuthenticationToken(customUserDetails, "", customUserDetails.getAuthorities());
			accessor.setUser(authentication);
			System.out.println("SEND user = "+accessor.getUser());
		}

		// TODO: SEND, SUBSCRIBE

		return message;
	}

}
