package ssafy.E207.domain.match.entity;

public enum RoomStatus {
	WAITING,   // 대기 중
	PLAYING,   // 게임 진행 중
	RESULT,    // 게임 종료 후 결과 화면
	TERMINATED // 방이 삭제되거나 종료됨(쓸지모르겠음)
}