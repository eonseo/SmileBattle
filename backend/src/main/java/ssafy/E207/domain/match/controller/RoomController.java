package ssafy.E207.domain.match.controller;

import org.json.simple.JSONObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import io.openvidu.java.client.OpenViduHttpException;
import io.openvidu.java.client.OpenViduJavaClientException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.match.dto.request.RoomCreateRequest;
import ssafy.E207.domain.match.dto.response.RoomCreateResponse;
import ssafy.E207.domain.match.dto.request.RoomJoinRequest;
import ssafy.E207.domain.match.dto.response.RoomJoinResponse;
import ssafy.E207.domain.match.dto.response.RoomListResponse;
import ssafy.E207.domain.match.service.RoomService;
import ssafy.E207.global.common.template.ResTemplate;
import ssafy.E207.global.jwt.UserPrincipal;

@RestController
@RequiredArgsConstructor
public class RoomController {
	private final RoomService roomService;

	// openVidu 웹훅
	// 세션(방) 종료, 참가자 퇴장 처리
	@PostMapping("/api/webhook")
	public ResponseEntity<String> handleWebhook(@RequestBody JSONObject json) {
		System.out.println("Webhook Received: " + json.toJSONString());
		roomService.handleWebhook(json);
		return new ResponseEntity<>(HttpStatus.OK);
	}

	// 방 리스트
	@GetMapping("/api/room/list")
	public ResponseEntity<ResTemplate<?>> getRoomList(
		@PageableDefault(size = 9, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		Page<RoomListResponse> roomList = roomService.getRoomList(pageable);
		return ResponseEntity.status(HttpStatus.OK)
			.body(ResTemplate.success(HttpStatus.OK, "방 목록 조회 성공", roomList));
	}

	// 방 개설
	@PostMapping("/api/room/create")
	public ResponseEntity<ResTemplate<?>> createRoom(@AuthenticationPrincipal UserPrincipal principal, @RequestBody RoomCreateRequest roomCreateRequest) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		RoomCreateResponse response = roomService.createRoom(principal.getUserId(), roomCreateRequest);
		return ResponseEntity.status(HttpStatus.OK)
			.body(ResTemplate.success(HttpStatus.OK, "방 개설 성공", response));
	}


	@PostMapping("/api/room/join")
	public ResponseEntity<?> joinRoom(@AuthenticationPrincipal UserPrincipal principal, @RequestBody RoomJoinRequest roomJoinRequest) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		try {
			RoomJoinResponse response = roomService.joinRoom(principal.getUserId(), roomJoinRequest);
			return ResponseEntity.status(HttpStatus.OK)
				.body(ResTemplate.success(HttpStatus.OK, "방 참여 성공", response));
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
				.body(ResTemplate.error(HttpStatus.BAD_REQUEST, e.getMessage()));
		}
	}

}
