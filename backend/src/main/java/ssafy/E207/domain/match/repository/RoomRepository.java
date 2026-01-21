package ssafy.E207.domain.match.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import ssafy.E207.domain.match.dto.RoomListResDto;
import ssafy.E207.domain.match.entity.Room;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {
	// @Query("SELECT new ssafy.E207.domain.match.dto.RoomListResDto(r.id, r.name, COUNT(p)) " +
	// 	"FROM Room r LEFT JOIN r.roomParticipants p " +
	// 	"GROUP BY r.id, r.name")
	// List<RoomListResDto> findAllWithParticipantCount();
	// List<Room> findAllByOrderByCreatedTimeDesc();

	Page<Room> findAll(Pageable pageable);
}