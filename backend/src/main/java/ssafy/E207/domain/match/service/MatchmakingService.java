package ssafy.E207.domain.match.service;// package com.example.demo.match.service;
//
// import java.util.Queue;
// import java.util.concurrent.ConcurrentLinkedQueue;
//
// import org.springframework.messaging.simp.SimpMessageSendingOperations;
// import org.springframework.stereotype.Service;
//
// import lombok.RequiredArgsConstructor;
//
// @RequiredArgsConstructor
// @Service
// public class MatchmakingService {
// 	private final Queue<String> waitingQueue = new ConcurrentLinkedQueue<>();
// 	private final SimpMessageSendingOperations messageTemplate;
//
// 	public synchronized void start(String username) {
// 		waitingQueue.add(username);
// 		System.out.println("현재 큐에 있는 유저:");
// 		for(String s : waitingQueue){
// 			System.out.println(s);
// 		}
// 		if (waitingQueue.size() >= 2) {
// 			System.out.println("매칭 시작");
// 			String user1 = waitingQueue.poll();
// 			String user2 = waitingQueue.poll();
// 			messageTemplate.convertAndSendToUser(
// 				user1,
// 				"/queue/match",
// 				"user1 매칭되었습니다"
// 			);
// 			messageTemplate.convertAndSendToUser(
// 				user2,
// 				"/queue/match",
// 				"user2 매칭되었습니다"
// 			);
// 		}
//
// 	}
//
// }
