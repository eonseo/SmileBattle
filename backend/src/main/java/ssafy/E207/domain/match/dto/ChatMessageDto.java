package ssafy.E207.domain.match.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageDto {
	public enum MessageType {
		CHAT, READY_CHANGE, BATTLE_START, BATTLE_END, LAUGH_DETECTED, PARTICIPANT_LEFT, SURRENDER, HOST_LEFT, ERROR
	}
	private MessageType type;
	private Long roomId;
	private Long senderId;
	private String senderNickname;
	private String message;
}