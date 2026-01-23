package ssafy.E207.domain.match.service;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.json.simple.JSONObject;
import org.json.simple.parser.JSONParser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.stereotype.Service;

import io.openvidu.java.client.ConnectionProperties;
import io.openvidu.java.client.ConnectionType;
import io.openvidu.java.client.OpenVidu;
import io.openvidu.java.client.OpenViduHttpException;
import io.openvidu.java.client.OpenViduJavaClientException;
import io.openvidu.java.client.OpenViduRole;
import io.openvidu.java.client.Session;
import io.openvidu.java.client.SessionProperties;
import jakarta.annotation.PostConstruct;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.auth.entity.User;
import ssafy.E207.domain.auth.repository.UserRepository;
import ssafy.E207.domain.match.dto.response.StompResponse;
import ssafy.E207.domain.match.dto.request.RoomCreateRequest;
import ssafy.E207.domain.match.dto.response.RoomCreateResponse;
import ssafy.E207.domain.match.dto.request.RoomJoinRequest;
import ssafy.E207.domain.match.dto.response.RoomJoinResponse;
import ssafy.E207.domain.match.dto.response.RoomListResponse;
import ssafy.E207.global.common.enums.StompMessageType;
import ssafy.E207.global.common.enums.ParticipantRole;
import ssafy.E207.domain.match.entity.Room;
import ssafy.E207.domain.match.entity.RoomParticipant;
import ssafy.E207.global.common.enums.RoomStatus;
import ssafy.E207.global.common.enums.RoomType;
import ssafy.E207.domain.match.repository.RoomParticipantRepository;
import ssafy.E207.domain.match.repository.RoomRepository;
import ssafy.E207.global.error.exception.NotFoundRoomException;
import ssafy.E207.global.error.exception.NotFoundUserException;

@Transactional
@RequiredArgsConstructor
@Service
public class RoomService {
	private final UserRepository userRepository;
	private final RoomRepository roomRepository;
	private final RoomParticipantRepository roomParticipantRepository;
	private final SimpMessageSendingOperations messageTemplate;
	private OpenVidu openVidu;

	// Map<세션고유식별자, 세션>
	private Map<String, Session> mapSessions = new ConcurrentHashMap<>();
	// Map<세션고유식별자, Map<사용자식별토큰, 사용자역할>>
	private Map<String, Map<String, OpenViduRole>> mapSessionNamesTokens = new ConcurrentHashMap<>();
	// 도커로 올린 openVidu 서버
	@Value("${openvidu.url}")
	private String OPENVIDU_URL;
	// 도커로 올린 openVidu 서버 시크릿키
	@Value("${openvidu.secret}")
	private String SECRET;

	@PostConstruct
	public void init() {
		this.openVidu = new OpenVidu(OPENVIDU_URL, SECRET);
	}

	public void handleWebhook(JSONObject json) {
		String event = (String)json.get("event");
		Long sessionId = Long.parseLong((String)json.get("sessionId")); // 방 ID

		// 참가자가 나간 경우
		if ("participantLeft".equals(event)) {
			try {
				JSONParser parser = new JSONParser();
				JSONObject serverData = (JSONObject)parser.parse((String)json.get("serverData"));

				UUID userId = UUID.fromString(serverData.get("userId").toString());
				String nickname = (String)serverData.get("nickname");

				System.out.println("from [" + sessionId + "] user [" + userId + "][" + nickname + "] left.");

				Optional<RoomParticipant> participantOptional = roomParticipantRepository.findByRoomIdAndUserId(
					sessionId, userId);

				Room room = roomRepository.findById(sessionId).orElseThrow();
				if (!room.getStatus().equals(RoomStatus.TERMINATED)) {
					StompResponse leaveMessage = new StompResponse();
					leaveMessage.setType(StompMessageType.RESPONSE_PARTICIPANT_LEFT);
					leaveMessage.setMessage("참여자가 나가 게임이 종료되었습니다.");
					room.updateStatus(RoomStatus.TERMINATED);
					messageTemplate.convertAndSend("/topic/" + sessionId, leaveMessage);
				}

				// // 해당 방에서 참여자 삭제
				// if (participantOptional.isPresent()) {
				// 	roomParticipantRepository.deleteByRoomIdAndUserId(sessionId, userId);
				//
				// 	// 퇴장하는 유저가 이 방의 방장인지 확인
				// 	RoomParticipant participant = participantOptional.get();
				// 	boolean isHost = (participant.getRole() == ParticipantRole.HOST);
				//
				// 	// 방장이 나갔다면 방 폭파
				// 	if (isHost) {
				// 		ChatMessageDto leaveMessage = new ChatMessageDto();
				// 		leaveMessage.setType(ChatMessageDto.MessageType.HOST_LEFT);
				// 		leaveMessage.setMessage("방장이 퇴장하여 방이 종료되었습니다.");
				// 		messageTemplate.convertAndSend("/topic/" + sessionId, leaveMessage);
				// 		roomRepository.deleteById(sessionId);
				// 	}
				// }

			} catch (Exception e) {
				System.err.println("Webhook participantLeft 처리 중 오류: " + e.getMessage());
			}
		}

		if ("sessionDestroyed".equals(event)) {
			try {
				System.out.println("room [" + sessionId + "] destroyed");

				// 방 삭제
				// roomparticipant cascade 삭제됨
				roomRepository.deleteById(sessionId);

				// 메모리에서 제거
				this.mapSessions.remove(sessionId);
				this.mapSessionNamesTokens.remove(sessionId);

			} catch (Exception e) {
				System.err.println("Webhook sessionDestroyed 처리 중 오류: " + e.getMessage());
			}
		}
	}

	public Page<RoomListResponse> getRoomList(Pageable pageable) {
		Page<Room> roomPage = roomRepository.findAll(pageable);

		Page<RoomListResponse> roomList = roomPage.map(room -> RoomListResponse.builder()
			.id(room.getId())
			.name(room.getName())
			.hostNickname(room.getHostNickname())
			.status(room.getStatus())
			.isPrivate(room.getPassword() != null && !room.getPassword().isEmpty())
			.participantCount(room.getRoomParticipants().size())
			.createdTime(room.getCreatedAt().toString())
			.build());

		return roomList;
	}

	public RoomCreateResponse createRoom(UUID userId, RoomCreateRequest roomCreateRequest) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		User user = userRepository.findById(userId)
			.orElseThrow(() -> new NotFoundUserException("해당 유저를 찾을 수 없습니다."));

		// 1. DB에 방 정보 저장
		Room savedRoom = Room.builder()
			.name(roomCreateRequest.getName())
			.password(roomCreateRequest.getPassword())
			.hostNickname(user.getNickname())
			.roomType(RoomType.RANKED)
			.build();
		roomRepository.save(savedRoom);

		// 2. OpenVidu 세션 및 커넥션 생성
		// 2-1. 세션 생성(=방 생성)
		String sessionId = String.valueOf(savedRoom.getId());
		SessionProperties properties = new SessionProperties.Builder().customSessionId(sessionId).build();
		Session session = this.openVidu.createSession(properties);

		// 2-2. 참가자 커넥션 생성(=참가자가 아래 정보를 가지고 방에 참가)
		OpenViduRole role = OpenViduRole.PUBLISHER;
		String data = String.format("{\"userId\":\"%s\", \"nickname\":\"%s\"}",
			user.getId(),
			user.getNickname());
		ConnectionProperties connectionProperties = new ConnectionProperties.Builder()
			.type(ConnectionType.WEBRTC)
			.data(data)
			.role(role)
			.build();

		// 2-3. 참가자 토큰 생성(=참가자를 식별할 수 있는 정보 생성)
		String token = session.createConnection(connectionProperties).getToken();

		// 3. 서버 메모리에 세션, 토큰, 롤 저장
		this.mapSessions.put(sessionId, session);
		this.mapSessionNamesTokens.put(sessionId, new ConcurrentHashMap<>());
		this.mapSessionNamesTokens.get(sessionId).put(token, role);

		// 4. 방 참가자 DB에 저장
		RoomParticipant chatParticipant = RoomParticipant.builder()
			.room(savedRoom)
			.user(user)
			//.role(ParticipantRole.HOST)
			.role(ParticipantRole.PARTICIPANT)
			//.isReady(true)
			.build();

		roomParticipantRepository.save(chatParticipant);

		// 5. 응답
		RoomCreateResponse response = RoomCreateResponse.builder()
			.id(savedRoom.getId())
			.name(savedRoom.getName())
			.token(token)
			.build();

		return response;
	}

	// TODO: 비번검증
	public RoomJoinResponse joinRoom(UUID userId, RoomJoinRequest roomJoinRequest) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		User user = userRepository.findById(userId)
			.orElseThrow(() -> new NotFoundUserException("사용자를 찾을 수 없습니다."));
		Room room = roomRepository.findById(roomJoinRequest.getId())
			.orElseThrow(() -> new NotFoundRoomException("존재하지 않는 방입니다."));
		// if (room.getPassword() != null && !room.getPassword().isEmpty()) {
		// 	if (!room.getPassword().equals(roomJoinReqDto.getPassword())) {
		// 	}
		// }

		// 1. OpenVidu 세션 가져오기
		String sessionId = String.valueOf(room.getId());
		Session session = this.mapSessions.get(sessionId);
		if (session == null) {
			throw new NotFoundRoomException("존재하지 않는 방입니다.");
		}

		// 2. 참가자 커넥션/토큰 생성
		OpenViduRole role = OpenViduRole.PUBLISHER;
		String data = String.format("{\"userId\":\"%s\", \"nickname\":\"%s\"}",
			user.getId(),
			user.getNickname());

		ConnectionProperties connectionProperties = new ConnectionProperties.Builder()
			.type(ConnectionType.WEBRTC)
			.data(data)
			.role(role)
			.build();

		String token = session.createConnection(connectionProperties).getToken();

		// 3. 서버 메모리에 토큰 저장
		this.mapSessionNamesTokens.get(sessionId).put(token, role);

		// 4. 방 참가자 DB에 저장 (이미 참여 중인지 체크함)
		Optional<RoomParticipant> participant = roomParticipantRepository.findByRoomAndUser(room, user);
		if (!participant.isPresent()) {
			RoomParticipant chatParticipant = RoomParticipant.builder()
				.room(room)
				.user(user)
				// .role(ParticipantRole.GUEST)
				.role(ParticipantRole.PARTICIPANT)
				.build();
			roomParticipantRepository.save(chatParticipant);
		}

		// 5. 응답
		RoomJoinResponse response = RoomJoinResponse.builder()
			.id(room.getId())
			.name(room.getName())
			.token(token)
			.build();

		return response;

	}

}
