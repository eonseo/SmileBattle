package ssafy.E207.domain.match.config;

import java.security.Principal;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ssafy.E207.domain.match.service.MatchmakingService;
import ssafy.E207.domain.match.service.RoomService;
import ssafy.E207.global.jwt.UserPrincipal;

// 로그용
@RequiredArgsConstructor
@Component
@Slf4j
public class StompEventHandler {
	private final Set<String> sessions = ConcurrentHashMap.newKeySet();
	private final RoomService roomService;
	private final MatchmakingService matchmakingService;

	@EventListener
	public void connectHandle(SessionConnectedEvent event) {
		StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
		sessions.add(accessor.getSessionId());
		log.info("connect session ID: {}", accessor.getSessionId());
		log.info("total session: {}", sessions.size());
	}

	@EventListener
	public void disconnectHandle(SessionDisconnectEvent event) {
		StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
		Principal principal = accessor.getUser();

		if (principal != null) {
			// UserPrincipal에서 userId 추출 (사용자님의 설정에 따라 다름)
			Authentication auth = (Authentication) principal;
			UserPrincipal userPrincipal = (UserPrincipal) auth.getPrincipal();
			UUID userId = userPrincipal.getUserId();

			log.info("유저 연결 끊김 감지: {}", userId);

			// 1. 매칭 대기열에서 제거
			matchmakingService.removeFromQueue(userId);

			Map<String, Object> sessionAttributes = accessor.getSessionAttributes();
			if (sessionAttributes != null && sessionAttributes.containsKey("SUBSCRIBED_ROOM_ID")) {
				String roomId = (String) sessionAttributes.get("SUBSCRIBED_ROOM_ID");
				log.info("연결 끊김 감지 - 유저가 있던 방 번호: {}", roomId);

				// 2. 해당 방에서 유저 제거 및 상대방 알림 로직 실행
				roomService.handleUserExit(Long.parseLong(roomId), userId);
			}
		}

		sessions.remove(accessor.getSessionId());
		log.info("disconnect session ID: {}", accessor.getSessionId());
		log.info("total session: {}", sessions.size());
	}
}
