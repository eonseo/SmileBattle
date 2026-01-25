package ssafy.E207.domain.match.dto.response;

import java.util.UUID;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ParticipantDetailDto {
	private UUID userId;
	private String nickname;
	private boolean isHost;
	private boolean isReady;
}
