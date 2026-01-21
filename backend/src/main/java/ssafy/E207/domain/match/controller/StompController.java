package ssafy.E207.domain.match.controller;

import java.security.Principal;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ssafy.E207.domain.match.dto.ChatMessageDto;
import ssafy.E207.domain.match.entity.Room;
import ssafy.E207.domain.match.entity.RoomParticipant;
import ssafy.E207.domain.match.entity.RoomStatus;
import ssafy.E207.domain.match.entity.RoomType;
import ssafy.E207.domain.match.repository.RoomParticipantRepository;
import ssafy.E207.domain.match.repository.RoomRepository;
import ssafy.E207.global.error.exception.NotFoundUserException;
import ssafy.E207.global.jwt.UserPrincipal;

@Slf4j
@Controller
@RequiredArgsConstructor
@Transactional
public class StompController {
	private final SimpMessageSendingOperations messageTemplate;
	private final RoomParticipantRepository roomParticipantRepository;
	private final RoomRepository roomRepository;
	//publish/{roomId}
	@MessageMapping("/{roomId}")
	public void sendMessage(@DestinationVariable Long roomId, ChatMessageDto chatMessageDto, Principal principal) {
		log.info("Received message type: {}, room: {}", chatMessageDto.getType(), roomId);
		Authentication auth = (Authentication) principal;
		UserPrincipal user = (UserPrincipal) auth.getPrincipal();
		UUID currentUserId = user.getUserId();
		Room room = roomRepository.findById(roomId).orElseThrow();

		log.info("Event: {} | Room: {} | User: {}",
			chatMessageDto.getType(), roomId, chatMessageDto.getSenderNickname());

		switch (chatMessageDto.getType()) {
			case READY_CHANGE:
				RoomParticipant participant = roomParticipantRepository.findByRoomIdAndUserId(roomId, currentUserId)
					.orElseThrow(() -> new NotFoundUserException("참가자 정보 없음"));
				log.info("User READY CHANGED", chatMessageDto.getSenderId());

				boolean isReady = "READY".equals(chatMessageDto.getMessage());
				participant.setReady(isReady);
				roomParticipantRepository.save(participant);

				if (room.getRoomType() == RoomType.RANKED) {
					List<RoomParticipant> participants = room.getRoomParticipants();

					if (participants.size() == 2 && participants.stream().allMatch(RoomParticipant::isReady)) {
						// 자동 시작
						System.out.println("자동 시작");

						Collections.shuffle(participants);
						Long firstTurnId = participants.get(0).getId();

						room.updateStatus(RoomStatus.PLAYING);
						roomRepository.saveAndFlush(room);
						ChatMessageDto res = ChatMessageDto.builder()
							.type(ChatMessageDto.MessageType.BATTLE_START)
							.roomId(room.getId())
							.message(firstTurnId.toString())
							.build();
						messageTemplate.convertAndSend("/topic/" + roomId, chatMessageDto);
						messageTemplate.convertAndSend("/topic/" + roomId, res);
						return;
					}
				}
				break;
			case LAUGH_DETECTED:
				log.info("LAUGH DETECTED from User {}", chatMessageDto.getSenderId());
				chatMessageDto.setMessage(chatMessageDto.getSenderNickname() + "님이 웃으셨습니다!");
				break;
			//
			// case BATTLE_START:
			// 	// 보낸 사람이 방장인가
			// 	RoomParticipant host = roomParticipantRepository
			// 		.findByRoomIdAndUserId(roomId, currentUserId)
			// 		.orElseThrow(() -> new RuntimeException("참가자 정보를 찾을 수 없습니다."));
			// 	if (!ParticipantRole.HOST.equals(host.getRole())) {
			// 		log.warn("권한 없음: 유저 {}는 방장이 아닙니다.", chatMessageDto.getSenderId());
			// 		return;
			// 	}
			//
			// 	// 모든 참여자가 준비되었는가
			// 	List<RoomParticipant> allParticipants = roomParticipantRepository.findAllByRoomId(roomId);
			// 	boolean hasUnreadyGuest = allParticipants.stream()
			// 		.filter(p -> p.getRole() == ParticipantRole.GUEST)
			// 		.anyMatch(p -> !p.isReady());
			//
			// 	if (hasUnreadyGuest) {
			// 		// 준비 안 된 사람 있으면 방장에게만 준비 안 됐다고 메시지 전송
			// 		ChatMessageDto errorMsg = new ChatMessageDto();
			// 		errorMsg.setType(ChatMessageDto.MessageType.ERROR);
			// 		errorMsg.setMessage("아직 준비되지 않은 참가자가 있습니다.");
			// 		System.out.println("방장 "+principal.getName()+"에게 에러 메세지 전송");
			// 		messageTemplate.convertAndSendToUser(principal.getName(), "/queue/errors", errorMsg);
			// 		return;
			// 	}
			// 	room.updateStatus(RoomStatus.PLAYING);
			// 	roomRepository.saveAndFlush(room);
			// 	break;
			case BATTLE_END:
				room.updateStatus(RoomStatus.TERMINATED);
				roomRepository.saveAndFlush(room);
				break;
			case SURRENDER:
				room.updateStatus(RoomStatus.TERMINATED);
				roomRepository.saveAndFlush(room);
				break;
		}

		messageTemplate.convertAndSend("/topic/" + roomId, chatMessageDto);
	}

}
