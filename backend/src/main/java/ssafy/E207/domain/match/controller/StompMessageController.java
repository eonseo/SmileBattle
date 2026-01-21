package ssafy.E207.domain.match.controller;

import java.security.Principal;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.stereotype.Controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ssafy.E207.domain.match.dto.StompMessage;
import ssafy.E207.domain.match.service.StompMessageService;

@Slf4j
@Controller
@RequiredArgsConstructor
public class StompMessageController {

	private final StompMessageService stompMessageService;

	//publish/{roomId}
	@MessageMapping("/{roomId}")
	public void handleMessage(@DestinationVariable Long roomId, StompMessage stompMessage, Principal principal) {
		stompMessageService.handleMessage(roomId, stompMessage, principal);
	}

}
