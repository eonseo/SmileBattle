package ssafy.E207.domain.match.controller;// package com.example.demo.match.controller;
//
// import java.security.Principal;
//
// import org.springframework.messaging.handler.annotation.MessageMapping;
// import org.springframework.security.core.Authentication;
// import org.springframework.security.core.context.SecurityContextHolder;
// import org.springframework.stereotype.Controller;
//
// import com.example.demo.auth.CustomUserDetails;
// import com.example.demo.match.service.MatchmakingService;
//
// import lombok.RequiredArgsConstructor;
//
// @Controller
// @RequiredArgsConstructor
// public class MatchmakingController {
// 	private final MatchmakingService matchmakingService;
//
//
// 	// 매칭을 시작하고, 클라이언트에게 매칭 시작되었다는 메세지 보냄
// 	// /api/publish/matchmaking/start
// 	@MessageMapping("/matchmaking/start")
// 	public void startMatchmaking(Principal principal) {
// 		System.out.println("principal: " + principal);
// 		if (principal instanceof Authentication) {
// 			Authentication auth = (Authentication) principal;
// 			CustomUserDetails user = (CustomUserDetails) auth.getPrincipal();
// 			matchmakingService.start(user.getUsername());
// 		} else {
// 			// fallback 처리 또는 예외 처리
// 			throw new IllegalStateException("Authentication 정보가 없습니다.");
// 		}
// 	}
//
//
// }
