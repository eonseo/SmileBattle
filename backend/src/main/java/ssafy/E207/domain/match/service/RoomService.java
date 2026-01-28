package ssafy.E207.domain.match.service;

import java.util.ArrayList;
import java.util.List;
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
import ssafy.E207.domain.match.dto.request.RoomJoinByCodeRequest;
import ssafy.E207.domain.user.repository.UserRepository;
import ssafy.E207.domain.match.dto.response.MatchmakingResultDto;
import ssafy.E207.domain.match.dto.response.ParticipantDetailDto;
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
import ssafy.E207.global.error.exception.InvalidRoomException;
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

				handleUserExit(sessionId, userId);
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

	public void handleUserExit(Long roomId, UUID userId) {
		try {
			Optional<RoomParticipant> participantOptional = roomParticipantRepository.findByRoomIdAndUserId(
				roomId, userId);
			if (participantOptional.isEmpty()) {
				return;
			}
			// 나간 사람 삭제
			RoomParticipant leavingParticipant = participantOptional.get();
			System.out.println("participant left:" + leavingParticipant);
			roomParticipantRepository.delete(leavingParticipant);
			roomParticipantRepository.flush();

			// 남은 참가자 수 0명이면 방 폭파
			long remainingParticipants = roomParticipantRepository.countByRoomId(roomId);
			Room room = roomRepository.findById(roomId).orElseThrow();
			if (remainingParticipants == 0) {
				System.out.println("방에 남은 인원이 없어 방을 폭파합니다: " + roomId);
				roomRepository.delete(room);
			}
			// 다른 참가자 남아 있을 때
			// 비밀방
			else if (RoomType.CASUAL.equals(room.getRoomType())) {
				// 비밀방 플레이중
				if (RoomStatus.PLAYING.equals(room.getStatus())) {
					StompResponse leaveMessage = new StompResponse();
					leaveMessage.setType(StompMessageType.RESPONSE_ROOM_DESTROYED);
					leaveMessage.setMessage("참여자가 나가 게임이 종료되었습니다.");
					room.updateStatus(RoomStatus.TERMINATED);
					messageTemplate.convertAndSend("/topic/" + roomId, leaveMessage);
				// 비밀방 대기중
				} else {
					// 나간 사람이 방장이면 새 방장 선정
					if (leavingParticipant.getRole().equals(ParticipantRole.HOST)) {
						Optional<RoomParticipant> nextHost = roomParticipantRepository.findFirstByRoomIdOrderByCreatedAtAsc(
							roomId);
						if (nextHost.isPresent()) {
							// 새 방장 선정
							UUID nextHostId = nextHost.get().getUser().getId();
							room.updateHostId(nextHostId);
							roomRepository.save(room);
							nextHost.get().updateIsReady(true);
							nextHost.get().updateRole(ParticipantRole.HOST);

							// 사람 나갔다고 알림
							StompResponse participantLeftMessage = new StompResponse();
							participantLeftMessage.setType(StompMessageType.RESPONSE_PARTICIPANT_LEFT);
							participantLeftMessage.setMessage(leavingParticipant.getUser().getNickname()+"님이 나가셨습니다.");
							participantLeftMessage.setData(Map.of("leftUserId", leavingParticipant.getUser().getId()));
							messageTemplate.convertAndSend("/topic/" + roomId, participantLeftMessage);

							// 웹소켓으로 방장 변경 알림
							StompResponse hostChangeMessage = new StompResponse();
							hostChangeMessage.setType(StompMessageType.RESPONSE_HOST_CHANGED);
							hostChangeMessage.setMessage(
								"방장이 " + nextHost.get().getUser().getNickname() + " 님으로 변경되었습니다.");
							hostChangeMessage.setData(Map.of("nextHostId", nextHostId)); // 새 방장 닉네임 전달
							messageTemplate.convertAndSend("/topic/" + roomId, hostChangeMessage);
						}
					// 나간 사람이 방장이 아닐 때
					}else{
						StompResponse participantLeftMessage = new StompResponse();
						participantLeftMessage.setType(StompMessageType.RESPONSE_PARTICIPANT_LEFT);
						participantLeftMessage.setMessage(leavingParticipant.getUser().getNickname()+"님이 나가셨습니다.");
						participantLeftMessage.setData(Map.of("leftUserId", leavingParticipant.getUser().getId()));
						messageTemplate.convertAndSend("/topic/" + roomId, participantLeftMessage);
					}
				}
				// 매칭전
			} else if (RoomType.RANKED.equals(room.getRoomType())) {
				if (!RoomStatus.TERMINATED.equals(room.getStatus())) {
					StompResponse leaveMessage = new StompResponse();
					leaveMessage.setType(StompMessageType.RESPONSE_ROOM_DESTROYED);
					leaveMessage.setMessage("참여자가 나가 게임이 종료되었습니다.");
					room.updateStatus(RoomStatus.TERMINATED);
					messageTemplate.convertAndSend("/topic/" + roomId, leaveMessage);
				}
			}

		} catch (Exception e) {
			System.err.println("Webhook participantLeft 처리 중 오류: " + e.getMessage());
		}
	}

	public Page<RoomListResponse> getRoomList(Pageable pageable) {
		Page<Room> roomPage = roomRepository.findByRoomType(RoomType.CASUAL, pageable);

		Page<RoomListResponse> roomList = roomPage.map(room -> {
			UUID hostId = room.getHostId();
			String hostNickname = null;
			if (hostId != null) {
				hostNickname = userRepository.findById(room.getHostId()).get().getNickname();
			}
			return RoomListResponse.builder()
				.id(room.getId())
				.name(room.getName())
				.hostNickname(hostNickname)
				.status(room.getStatus())
				.isPrivate(room.getPassword() != null && !room.getPassword().isEmpty())
				.participantCount(room.getRoomParticipants().size())
				.createdTime(room.getCreatedAt().toString())
				.build();
		});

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
			.roomCode(generateUniqueRoomCode())
			.password(roomCreateRequest.getPassword())
			.hostId(userId)
			.roomType(RoomType.CASUAL)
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
			.role(ParticipantRole.HOST)
			.isReady(true)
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

	public MatchmakingResultDto createRoomFromMatchmaking(UUID userId1, UUID userId2) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		User user1 = userRepository.findById(userId1)
			.orElseThrow(() -> new NotFoundUserException("해당 유저를 찾을 수 없습니다."));

		User user2 = userRepository.findById(userId2)
			.orElseThrow(() -> new NotFoundUserException("해당 유저를 찾을 수 없습니다."));

		// 1. DB에 방 정보 저장
		Room savedRoom = Room.builder()
			.name(user1.getNickname() + " vs " + user2.getNickname())
			.roomCode(generateUniqueRoomCode())
			//.password(UUID.randomUUID().toString())
			.hostId(user1.getId())
			.roomType(RoomType.RANKED)
			.build();
		roomRepository.save(savedRoom);

		// 2. OpenVidu 세션 및 커넥션 생성
		// 2-1. 세션 생성(=방 생성)
		String sessionId = String.valueOf(savedRoom.getId());
		SessionProperties properties = new SessionProperties.Builder().customSessionId(sessionId).build();
		Session session = this.openVidu.createSession(properties);

		// 2-2. 참가자 커넥션 생성(=참가자가 아래 정보를 가지고 방에 참가)
		OpenViduRole role1 = OpenViduRole.PUBLISHER;
		String data1 = String.format("{\"userId\":\"%s\", \"nickname\":\"%s\"}",
			user1.getId(),
			user1.getNickname());
		ConnectionProperties connectionProperties1 = new ConnectionProperties.Builder()
			.type(ConnectionType.WEBRTC)
			.data(data1)
			.role(role1)
			.build();

		OpenViduRole role2 = OpenViduRole.PUBLISHER;
		String data2 = String.format("{\"userId\":\"%s\", \"nickname\":\"%s\"}",
			user2.getId(),
			user2.getNickname());
		ConnectionProperties connectionProperties2 = new ConnectionProperties.Builder()
			.type(ConnectionType.WEBRTC)
			.data(data2)
			.role(role2)
			.build();

		// 2-3. 참가자 토큰 생성(=참가자를 식별할 수 있는 정보 생성)
		String token1 = session.createConnection(connectionProperties1).getToken();
		String token2 = session.createConnection(connectionProperties2).getToken();

		// 3. 서버 메모리에 세션, 토큰, 롤 저장
		this.mapSessions.put(sessionId, session);
		this.mapSessionNamesTokens.put(sessionId, new ConcurrentHashMap<>());
		this.mapSessionNamesTokens.get(sessionId).put(token1, role1);
		this.mapSessionNamesTokens.get(sessionId).put(token2, role2);

		// 4. 방 참가자 DB에 저장
		// 및 참가자 정보 생성
		RoomParticipant participant1 = RoomParticipant.builder()
			.room(savedRoom)
			.user(user1)
			//.role(ParticipantRole.HOST)
			.role(ParticipantRole.PARTICIPANT)
			//.isReady(true)
			.build();
		RoomParticipant participant2 = RoomParticipant.builder()
			.room(savedRoom)
			.user(user2)
			//.role(ParticipantRole.HOST)
			.role(ParticipantRole.PARTICIPANT)
			//.isReady(true)
			.build();

		roomParticipantRepository.save(participant1);
		roomParticipantRepository.save(participant2);

		List<ParticipantDetailDto> participantInfos = new ArrayList<>();
		ParticipantDetailDto participantInfo1 = ParticipantDetailDto.builder()
			.isReady(participant1.isReady())
			.isHost(false)
			.nickname(participant1.getUser().getNickname())
			.userId(participant1.getUser().getId())
			.build();
		participantInfos.add(participantInfo1);
		ParticipantDetailDto participantInfo2 = ParticipantDetailDto.builder()
			.isReady(participant2.isReady())
			.isHost(false)
			.nickname(participant2.getUser().getNickname())
			.userId(participant2.getUser().getId())
			.build();
		participantInfos.add(participantInfo2);

		// 5. 응답
		return MatchmakingResultDto.builder()
			.id(savedRoom.getId())
			.name(savedRoom.getName())
			.token1(token1)
			.token2(token2)
			.participants(participantInfos)
			.build();

	}

	public RoomJoinResponse joinRoom(UUID userId, RoomJoinRequest roomJoinRequest) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		User user = userRepository.findById(userId)
			.orElseThrow(() -> new NotFoundUserException("사용자를 찾을 수 없습니다."));
		Room room = roomRepository.findById(roomJoinRequest.getId())
			.orElseThrow(() -> new NotFoundRoomException("존재하지 않는 방입니다."));
		List<RoomParticipant> participants = roomParticipantRepository.findAllByRoomId(room.getId());

		// 인원수 제한 검사
		if (participants.size() >= room.getMaxParticipants()) {
			throw new IllegalStateException("방이 꽉 찼습니다.");
		}

		// 비번 검사
		if (room.getPassword() != null && !room.getPassword().isEmpty()) {
			if (!room.getPassword().equals(roomJoinRequest.getPassword())) {
				throw new IllegalStateException("비밀번호가 틀렸습니다.");
			}
		}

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
		// 및 반환용 정보 생성
		List<ParticipantDetailDto> participantInfos = new ArrayList<>();
		boolean hasJoined = false;
		for (RoomParticipant p : participants) {
			if (p.getUser().getId().equals(userId)) {
				hasJoined = true;
			}
			ParticipantDetailDto participantInfo = ParticipantDetailDto.builder()
				.isReady(p.isReady())
				.isHost(p.getRole().equals(ParticipantRole.HOST) ? true : false)
				.nickname(p.getUser().getNickname())
				.userId(p.getUser().getId())
				.build();
			participantInfos.add(participantInfo);
		}

		if (!hasJoined) {
			RoomParticipant chatParticipant = RoomParticipant.builder()
				.room(room)
				.user(user)
				// .role(ParticipantRole.GUEST)
				.role(ParticipantRole.PARTICIPANT)
				.build();
			roomParticipantRepository.save(chatParticipant);
			// 자신도 들어가게
			ParticipantDetailDto participantInfo = ParticipantDetailDto.builder()
				.isReady(chatParticipant.isReady())
				.nickname(chatParticipant.getUser().getNickname())
				.userId(chatParticipant.getUser().getId())
				.build();
			participantInfos.add(participantInfo);

			StompResponse joinedMessage = new StompResponse();
			joinedMessage.setType(StompMessageType.RESPONSE_PARTICIPANT_JOINED);
			joinedMessage.setMessage("새로운 참가자가 참여했습니다.");
			joinedMessage.setData(Map.of("userId", chatParticipant.getUser().getId(), "nickname", chatParticipant.getUser().getNickname()));
			messageTemplate.convertAndSend("/topic/" + sessionId, joinedMessage);
		}

		// 5. 응답
		RoomJoinResponse response = RoomJoinResponse.builder()
			.id(room.getId())
			.name(room.getName())
			.token(token)
			.participants(participantInfos)
			.build();

		return response;

	}

	public RoomJoinResponse joinRoomByCode(UUID userId, RoomJoinByCodeRequest request) throws
		OpenViduJavaClientException,
		OpenViduHttpException {
		User user = userRepository.findById(userId)
			.orElseThrow(() -> new NotFoundUserException("사용자를 찾을 수 없습니다."));
		Room room = roomRepository.findByRoomCode(request.roomCode())
			.orElseThrow(() -> new NotFoundRoomException("존재하지 않는 방입니다."));
		List<RoomParticipant> participants = roomParticipantRepository.findAllByRoomId(room.getId());

		// 인원수 제한 검사
		if (participants.size() >= room.getMaxParticipants()) {
			throw new IllegalStateException("방이 꽉 찼습니다.");
		}

		// 비번 검사 안함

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
		// 및 반환용 정보 생성
		List<ParticipantDetailDto> participantInfos = new ArrayList<>();
		boolean hasJoined = false;
		for (RoomParticipant p : participants) {
			if (p.getUser().getId().equals(userId)) {
				hasJoined = true;
			}
			ParticipantDetailDto participantInfo = ParticipantDetailDto.builder()
				.isReady(p.isReady())
				.isHost(p.getRole().equals(ParticipantRole.HOST) ? true : false)
				.nickname(p.getUser().getNickname())
				.userId(p.getUser().getId())
				.build();
			participantInfos.add(participantInfo);
		}

		if (!hasJoined) {
			RoomParticipant chatParticipant = RoomParticipant.builder()
				.room(room)
				.user(user)
				// .role(ParticipantRole.GUEST)
				.role(ParticipantRole.PARTICIPANT)
				.build();
			roomParticipantRepository.save(chatParticipant);
			// 자신도 들어가게
			ParticipantDetailDto participantInfo = ParticipantDetailDto.builder()
				.isReady(chatParticipant.isReady())
				.nickname(chatParticipant.getUser().getNickname())
				.userId(chatParticipant.getUser().getId())
				.build();
			participantInfos.add(participantInfo);

			StompResponse joinedMessage = new StompResponse();
			joinedMessage.setType(StompMessageType.RESPONSE_PARTICIPANT_JOINED);
			joinedMessage.setMessage("새로운 참가자가 참여했습니다.");
			joinedMessage.setData(Map.of("userId", chatParticipant.getUser().getId(), "nickname", chatParticipant.getUser().getNickname()));
			messageTemplate.convertAndSend("/topic/" + sessionId, joinedMessage);
		}

		// 5. 응답
		RoomJoinResponse response = RoomJoinResponse.builder()
			.id(room.getId())
			.name(room.getName())
			.token(token)
			.participants(participantInfos)
			.build();

		return response;

	}

	public String verifyAndRetrieveRoomCode(UUID userId, Long roomId) {
		Room room = roomRepository.findById(roomId)
			.orElseThrow(() -> new NotFoundRoomException("해당 방을 찾을 수 없습니다."));

		if(RoomType.RANKED.equals(room.getRoomType())){
			throw new InvalidRoomException("매칭으로 만들어진 방은 초대 링크를 생성할 수 없습니다.");
		}

		RoomParticipant participant = roomParticipantRepository.findByRoomIdAndUserId(roomId, userId)
			.orElseThrow(() -> new NotFoundUserException("해당 방에 해당 유저가 없습니다."));

		return room.getRoomCode();
	}

	private String generateUniqueRoomCode() {
		String code;
		do {
			// 6자리 랜덤 코드 생성
			code = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
		} while (roomRepository.existsByRoomCode(code)); // DB에 이미 있는지 체크

		return code;
	}
}
