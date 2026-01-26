package ssafy.E207.domain.user.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ssafy.E207.domain.user.exception.DuplicateNicknameMessageException;
import ssafy.E207.domain.user.service.UserService;
import ssafy.E207.global.common.template.ResTemplate;

@RestController
@RequiredArgsConstructor
@RequestMapping("/user")
public class UserController {

    private final UserService userService;

    /**
     * [API] 닉네임 중복 체크
     *
     * GET /users/check/nickname?nickname=닉네임
     *
     * - 200: 사용 가능/중복 (message로 구분)
     * - 400: 유효하지 않은 닉네임
     * - 409: 중복 닉네임
     */
    @GetMapping("/check/nickname")
    public ResTemplate<Void> checkNickname(@RequestParam("nickname") String nickname) {
        userService.validateNicknameFormatOrThrow(nickname);

        boolean exists = userService.isNicknameTaken(nickname);
        if (exists) {
            throw DuplicateNicknameMessageException.duplicated();
        }

        return ResTemplate.success(HttpStatus.OK, "사용 가능한 닉네임입니다.");
    }
}
