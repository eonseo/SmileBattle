package ssafy.E207.domain.user.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ssafy.E207.domain.user.dto.request.UpdateMarketingRequest;
import ssafy.E207.domain.user.dto.request.UpdateProfileImageRequest;
import ssafy.E207.domain.user.dto.request.UpdateUserInfoRequest;
import ssafy.E207.domain.user.dto.response.MyInfoResponse;
import ssafy.E207.domain.user.dto.response.UserChangeResponse;
import ssafy.E207.domain.user.exception.DuplicateNicknameMessageException;
import ssafy.E207.domain.user.service.UserService;
import ssafy.E207.global.common.template.ResTemplate;
import ssafy.E207.global.jwt.UserPrincipal;

@RestController
@RequiredArgsConstructor
@RequestMapping("/user")
public class UserController {

    private final UserService userService;

    /**
     * [API] 닉네임 중복 체크
     *
     * GET /user/check/nickname?nickname=닉네임
     *
     * - 200: 사용 가능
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

    /**
     * [API] 내 정보 조회
     *
     * GET /user
     */
    @GetMapping
    public ResTemplate<MyInfoResponse> getMyInfo(@AuthenticationPrincipal UserPrincipal principal) {
        MyInfoResponse data = userService.getMyInfo(principal.getUserId());
        return ResTemplate.success(HttpStatus.OK, "사용자 정보 조회 성공", data);
    }

    /**
     * [API] 마케팅 수신동의 변경
     *
     * PATCH /user/change/marketing
     */
    @PatchMapping("/change/marketing")
    public ResTemplate<Void> changeMarketing(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateMarketingRequest request
    ) {
        userService.changeMarketing(principal.getUserId(), request.isMarketing());
        return ResTemplate.success(HttpStatus.OK, "마케팅 수신 동의 변경 성공");
    }

    /**
     * [API] 유저 프로필 이미지 변경
     *
     * PATCH /user/change/profileImage
     */
    @PatchMapping("/change/profileImage")
    public ResTemplate<Void> changeProfileImage(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileImageRequest request
    ) {
        userService.changeProfileImage(principal.getUserId(), request.profileImageUrl());
        return ResTemplate.success(HttpStatus.OK, "유저 프로필 이미지 변경 성공");
    }

    /**
     * [API] 개인정보 수정
     *
     * PATCH /user/change
     *
     * - nickname (optional)
     * - isMarketing (optional)
     */
    @PatchMapping("/change")
    public ResTemplate<UserChangeResponse> changeUserInfo(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) UpdateUserInfoRequest request
    ) {
        UserChangeResponse data = userService.changeUserInfo(principal.getUserId(), request);
        return ResTemplate.success(HttpStatus.OK, "정보 수정 성공", data);
    }
}
