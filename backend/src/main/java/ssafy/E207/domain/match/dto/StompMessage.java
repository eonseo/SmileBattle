package ssafy.E207.domain.match.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import ssafy.E207.global.common.enums.MessageType;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StompMessage {
	private MessageType type;
	private Long roomId;
	private Long senderId;
	private String senderNickname;
	private String message;
}