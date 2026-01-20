package ssafy.E207.domain.match.controller;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import org.json.simple.JSONObject;
import org.json.simple.parser.JSONParser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import io.openvidu.java.client.ConnectionProperties;
import io.openvidu.java.client.ConnectionType;
import io.openvidu.java.client.OpenVidu;
import io.openvidu.java.client.OpenViduHttpException;
import io.openvidu.java.client.OpenViduJavaClientException;
import io.openvidu.java.client.OpenViduRole;
import io.openvidu.java.client.Session;
import io.openvidu.java.client.SessionProperties;
import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.match.dto.ChatMessageDto;
import ssafy.E207.domain.match.dto.RoomCreateReqDto;
import ssafy.E207.domain.match.dto.RoomCreateResDto;
import ssafy.E207.domain.match.dto.RoomJoinReqDto;
import ssafy.E207.domain.match.dto.RoomJoinResDto;
import ssafy.E207.domain.match.dto.RoomListDto;
import ssafy.E207.domain.match.entity.ParticipantRole;
import ssafy.E207.domain.match.entity.Room;
import ssafy.E207.domain.match.entity.RoomParticipant;
import ssafy.E207.domain.match.repository.RoomParticipantRepository;
import ssafy.E207.domain.match.repository.RoomRepository;
import ssafy.E207.domain.match.service.RoomService;
import ssafy.E207.domain.user.entity.User;
import ssafy.E207.domain.user.repository.UserRepository;
import ssafy.E207.global.common.template.ResTemplate;
import ssafy.E207.global.jwt.CustomUserDetails;

@RestController
@RequiredArgsConstructor
public class RoomController {
	private final RoomService roomService;

	// 사용자 id security context에서 불러오는 공통 메서드
	public Long getUserId() {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		CustomUserDetails user = (CustomUserDetails)auth.getPrincipal();
		Long userId = Long.valueOf(user.getUsername());
		return userId;
	}

	// openVidu 웹훅
	// 세션(방) 종료, 참가자 퇴장 처리
	@PostMapping("/api/webhook")
	@Transactional
	public ResponseEntity<String> handleWebhook(@RequestBody JSONObject json) {
		System.out.println("Webhook Received: " + json.toJSONString());
		roomService.handleWebhook(json);

		return new ResponseEntity<>(HttpStatus.OK);
	}

	// 방 리스트
	@GetMapping("/api/room/list")
	public ResponseEntity<ResTemplate<?>> getRoomList(
		@PageableDefault(size = 9, sort = "createdTime", direction = Sort.Direction.DESC) Pageable pageable) {
		Page<RoomListDto> roomList = roomService.getRoomList(pageable);
		return ResponseEntity.status(HttpStatus.OK)
			.body(ResTemplate.success(HttpStatus.OK, "방 목록 조회 성공", roomList));
	}

	// 방 개설
	@PostMapping("/api/room/create")
	public ResponseEntity<ResTemplate<?>> createRoom(@RequestBody RoomCreateReqDto roomCreateReqDto) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		RoomCreateResDto response = roomService.createRoom(getUserId(), roomCreateReqDto);
		return ResponseEntity.status(HttpStatus.OK)
			.body(ResTemplate.success(HttpStatus.OK, "방 개설 성공", response));
	}


	@PostMapping("/api/room/join")
	public ResponseEntity<?> joinRoom(@RequestBody RoomJoinReqDto roomJoinReqDto) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		RoomJoinResDto response = roomService.joinRoom(getUserId(), roomJoinReqDto);
		return ResponseEntity.status(HttpStatus.OK)
			.body(ResTemplate.success(HttpStatus.OK, "방 참여 성공", response));
	}

}
