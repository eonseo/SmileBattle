package ssafy.E207.domain.match.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import ssafy.E207.domain.match.entity.Room;
import ssafy.E207.domain.match.entity.RoomParticipant;
import ssafy.E207.domain.user.entity.User;

@Repository
public interface RoomParticipantRepository extends JpaRepository<RoomParticipant, Long> {
	List<RoomParticipant> findByRoom(Room room);
	Optional<RoomParticipant> findByRoomAndUser(Room Room, User user);
	Optional<RoomParticipant> findByRoomIdAndUserId(Long roomId, Long userId);
	void deleteByRoomIdAndUserId(Long roomId, Long userId);
	List<RoomParticipant> findAllByRoomId(Long roomId);
}
