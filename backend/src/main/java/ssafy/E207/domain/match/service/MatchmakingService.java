package ssafy.E207.domain.match.service;

import java.util.Map;
import java.util.Queue;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedQueue;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.stereotype.Service;

import io.openvidu.java.client.OpenViduHttpException;
import io.openvidu.java.client.OpenViduJavaClientException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.match.dto.request.RoomCreateRequest;
import ssafy.E207.domain.match.dto.response.MatchmakingResultDto;
import ssafy.E207.domain.match.dto.response.StompResponse;
import ssafy.E207.domain.match.entity.Room;
import ssafy.E207.global.common.enums.StompMessageType;

@RequiredArgsConstructor
@Service
public class MatchmakingService {
	//private final Queue<UUID> waitingQueue = new ConcurrentLinkedQueue<>();
	//private final RoomService roomService;
	//private final SimpMessageSendingOperations messageTemplate;

	private final RedisTemplate<String, String> redisTemplate;
	private static final String WAITING_KEY = "match:queue";
	private static final String WAITING_SET = "match:set";

	public void addToQueue(UUID userId) {
		String stringUserId = userId.toString();

		// set add 결과
		Long addedCount = redisTemplate.opsForSet().add(WAITING_SET, stringUserId);

		// 1이면 새로 추가 성공, 0이면 이미 존재, null이면 에러
		if (addedCount != null && addedCount > 0) {
			redisTemplate.opsForList().rightPush(WAITING_KEY, stringUserId);
		}
	}

	public void removeFromQueue(UUID userId) {
		String stringUserId = userId.toString();
		redisTemplate.opsForList().remove(WAITING_KEY, 1, stringUserId);
		redisTemplate.opsForSet().remove(WAITING_SET, stringUserId);
	}

	// public synchronized void addToQueue(UUID userId) throws OpenViduJavaClientException, OpenViduHttpException {
	// 	if (waitingQueue.contains(userId)) {
	// 		return;
	// 	}
	//
	// 	waitingQueue.add(userId);
	// 	//System.out.println("현재 큐에 있는 유저:");
	// 	// for(UUID id : waitingQueue){
	// 	// 	System.out.println(id.toString());
	// 	// }
	//
	// 	if (waitingQueue.size() >= 2) {
	// 		//System.out.println("매칭 시작");
	// 		UUID userId1 = waitingQueue.poll();
	// 		UUID userId2 = waitingQueue.poll();
	//
	//
	// 		RoomCreateRequest roomCreateRequest = RoomCreateRequest.builder()
	// 			.name(userId1 + "vs" + userId2)
	// 			.build();
	// 		MatchmakingResultDto resultDto = roomService.createRoomFromMatchmaking(userId1, userId2);
	//
	// 		messageTemplate.convertAndSendToUser(
	// 			userId1.toString(),
	// 			"/queue/match",
	// 			StompResponse.builder()
	// 				.type(StompMessageType.RESPONSE_MATCHMAKING_SUCCESS)
	// 				.senderId(null)
	// 				.senderNickname("시스템")
	// 				.message("매칭이 완료되었습니다.")
	// 				.data(Map.of("id", resultDto.getId(), "name", resultDto.getName(), "token", resultDto.getToken1(), "participants", resultDto.getParticipants()))
	// 				.build()
	// 		);
	// 		messageTemplate.convertAndSendToUser(
	// 			userId2.toString(),
	// 			"/queue/match",
	// 			StompResponse.builder()
	// 				.type(StompMessageType.RESPONSE_MATCHMAKING_SUCCESS)
	// 				.senderId(null)
	// 				.senderNickname("시스템")
	// 				.message("매칭이 완료되었습니다.")
	// 				.data(Map.of("id", resultDto.getId(), "name", resultDto.getName(), "token", resultDto.getToken2(), "participants", resultDto.getParticipants()))
	// 				.build()
	// 		);
	// 	}
	// }
	//
	// public void removeFromQueue(UUID userId) {
	// 	waitingQueue.remove(userId);
	// }

}
