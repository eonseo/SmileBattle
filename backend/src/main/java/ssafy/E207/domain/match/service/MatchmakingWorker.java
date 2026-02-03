package ssafy.E207.domain.match.service;

import java.util.Map;
import java.util.UUID;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import io.openvidu.java.client.OpenViduHttpException;
import io.openvidu.java.client.OpenViduJavaClientException;
import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.match.dto.response.MatchmakingResultDto;
import ssafy.E207.domain.match.dto.response.StompResponse;
import ssafy.E207.global.common.enums.StompMessageType;

@Component
@RequiredArgsConstructor
public class MatchmakingWorker {
	private final RedisTemplate<String, String> redisTemplate;
	private final RoomService roomService;
	private final SimpMessageSendingOperations messageTemplate;

	// 0.5초마다 큐를 확인하여 2명이 있으면 매칭 진행
	@Scheduled(fixedDelay = 500)
	public void run() throws OpenViduJavaClientException, OpenViduHttpException {
		while (true) {
			// Redis에서 두 명을 원자적으로 꺼내올 수 없으므로 갯수 체크 후 Pop
			Long size = redisTemplate.opsForList().size("match:queue");
			if (size == null || size < 2) break;

			System.out.println("매칭 완료");
			String user1 = redisTemplate.opsForList().leftPop("match:queue");
			String user2 = redisTemplate.opsForList().leftPop("match:queue");

			if (user1 != null && user2 != null) {
				redisTemplate.opsForSet().remove("match:set", user1, user2);

				// 여기가 500ms~1s 걸리는 병목 지점이지만,
				// 별도 스레드(Worker)라 유저의 HTTP 응답에는 영향 없음!
				MatchmakingResultDto resultDto = roomService.createRoomFromMatchmaking(
					UUID.fromString(user1), UUID.fromString(user2)
				);


				messageTemplate.convertAndSendToUser(
					user1.toString(),
					"/queue/match",
					StompResponse.builder()
						.type(StompMessageType.RESPONSE_MATCHMAKING_SUCCESS)
						.senderId(null)
						.senderNickname("시스템")
						.message("매칭이 완료되었습니다.")
						.data(
							Map.of("id", resultDto.getId(), "name", resultDto.getName(), "token", resultDto.getToken1(),
								"participants", resultDto.getParticipants()))
						.build()
				);
				messageTemplate.convertAndSendToUser(
					user2.toString(),
					"/queue/match",
					StompResponse.builder()
						.type(StompMessageType.RESPONSE_MATCHMAKING_SUCCESS)
						.senderId(null)
						.senderNickname("시스템")
						.message("매칭이 완료되었습니다.")
						.data(
							Map.of("id", resultDto.getId(), "name", resultDto.getName(), "token", resultDto.getToken2(),
								"participants", resultDto.getParticipants()))
						.build()
				);
			}
		}
	}
}