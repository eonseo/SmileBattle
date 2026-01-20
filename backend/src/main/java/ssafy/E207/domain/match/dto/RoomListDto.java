package ssafy.E207.domain.match.dto;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import ssafy.E207.domain.match.entity.RoomStatus;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomListDto {
	private Long id;
	private String name;
	private String hostNickname;
	private RoomStatus status;
	private boolean isPrivate;
	private int participantCount;
	private String createdTime; // 정렬용
}
