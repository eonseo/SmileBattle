package ssafy.E207.domain.match.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import ssafy.E207.domain.match.entity.Room;
import ssafy.E207.global.common.enums.RoomType;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {
	Page<Room> findAll(Pageable pageable);
	Page<Room> findByRoomType(RoomType roomType, Pageable pageable);
	Optional<Room> findByRoomCode(String roomCode);
	boolean existsByRoomCode(String roomCode);
}