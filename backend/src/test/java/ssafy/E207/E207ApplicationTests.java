package ssafy.E207;

import static org.junit.Assert.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import io.openvidu.java.client.OpenViduHttpException;
import io.openvidu.java.client.OpenViduJavaClientException;
import jakarta.transaction.Transactional;
import ssafy.E207.domain.auth.entity.User;
import ssafy.E207.domain.match.dto.request.RoomCreateRequest;
import ssafy.E207.domain.match.dto.request.RoomJoinRequest;
import ssafy.E207.domain.match.dto.response.RoomCreateResponse;
import ssafy.E207.domain.match.entity.Room;
import ssafy.E207.domain.match.entity.RoomParticipant;
import ssafy.E207.domain.match.repository.RoomParticipantRepository;
import ssafy.E207.domain.match.repository.RoomRepository;
import ssafy.E207.domain.match.service.RoomService;
import ssafy.E207.domain.user.repository.UserRepository;
import ssafy.E207.domain.user.service.UserService;
import ssafy.E207.global.common.enums.OAuthProvider;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
@ActiveProfiles("test")
class E207ApplicationTests {
	@LocalServerPort
	private int port;
	@Autowired
	private UserRepository userRepository;
	@Autowired
	private RoomRepository roomRepository;
	@Autowired
	private RoomParticipantRepository roomParticipantRepository;

	@Autowired
	private RoomService roomService;

	private List<User> users;

	@BeforeEach
	public void createUsers() {
		users = new ArrayList<>();
		for (int i = 1; i <= 10; i++) {
			User savedUser = User.builder()
				.oauthId("h" + i)
				.oauthProvider(OAuthProvider.KAKAO)
				.nickname("hong gildong" + i)
				.isMarketing(true)
				.build();
			userRepository.save(savedUser);
			users.add(savedUser);
		}
	}

	class joinRoomWorker implements Runnable {
		private CountDownLatch latch;
		private UUID userId;
		private Long roomId;

		public joinRoomWorker(CountDownLatch latch, UUID userId, Long roomId) {
			this.latch = latch;
			this.userId = userId;
			this.roomId = roomId;
		}

		@Override
		public void run() {
			try {
				RoomJoinRequest roomJoinRequest = RoomJoinRequest.builder()
					.id(roomId)
					.build();
				roomService.joinRoom(userId, roomJoinRequest);
				System.out.println("thread ");
			} catch (Exception e) {
				e.printStackTrace();
			} finally {
				if (this.latch == null) {
					return;
				}
				latch.countDown();
			}
		}
	}

	@Test
	void contextLoads() {
	}

	@Test
	public void 동시에_9명이_입장시도() throws InterruptedException, OpenViduJavaClientException, OpenViduHttpException {
		// 임시 방장
		User host = users.get(0);
		RoomCreateRequest roomCreateRequest = RoomCreateRequest.builder()
			.name("test room")
			.build();
		RoomCreateResponse response = roomService.createRoom(host.getId(), roomCreateRequest);
		Room createdRoom = roomRepository.findById(response.getId()).orElseThrow();
		System.out.println("max participant: "+createdRoom.getMaxParticipants());

		// 방 들어가기
		CountDownLatch latch = new CountDownLatch(9);
		System.out.println("latch start");
		for (int i = 1; i < 10; i++) {
			User participant = users.get(i);
			new Thread(new joinRoomWorker(latch, participant.getId(), response.getId())).start();
		}
		latch.await();

		assertEquals(2L, roomParticipantRepository.countByRoomId(response.getId()).longValue());

		System.out.println("latch end");
	}

	@Test
	public void 락_유지_시간_확인_테스트() throws InterruptedException, OpenViduJavaClientException, OpenViduHttpException {
		// 임시 방장
		User host = users.get(0);
		RoomCreateRequest roomCreateRequest = RoomCreateRequest.builder()
			.name("test room")
			.build();
		RoomCreateResponse response = roomService.createRoom(host.getId(), roomCreateRequest);
		Room createdRoom = roomRepository.findById(response.getId()).orElseThrow();
		System.out.println("max participant: "+createdRoom.getMaxParticipants());

		RoomJoinRequest roomJoinRequest = RoomJoinRequest.builder()
			.id(createdRoom.getId())
			.build();
		// 스레드 A: 먼저 들어가서 10초간 락을 쥐고 대기함
		new Thread(() -> {
			try {
				roomService.joinRoom(users.get(1).getId(), roomJoinRequest);
			} catch (OpenViduJavaClientException e) {
				throw new RuntimeException(e);
			} catch (OpenViduHttpException e) {
				throw new RuntimeException(e);
			}
		}).start();

		// 1초 뒤 스레드 B가 입장을 시도함
		Thread.sleep(1000);

		long startTime = System.currentTimeMillis();
		System.out.println("스레드 B: 입장 시도...");

		roomService.joinRoom(users.get(2).getId(), roomJoinRequest); // 여기서 스레드 A가 끝날 때까지 블로킹 됨

		long endTime = System.currentTimeMillis();
		System.out.println("스레드 B: 입장 완료! 소요 시간: " + (endTime - startTime) + "ms");

		// 소요 시간이 9000ms(9초) 이상이라면, 락은 save 시점이 아니라
		// 메서드가 완전히 끝날 때까지 유지된 것입니다.
	}
}
