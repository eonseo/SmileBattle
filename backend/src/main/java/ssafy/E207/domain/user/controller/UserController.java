package ssafy.E207.domain.user.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.user.dto.UserListResDto;
import ssafy.E207.domain.user.dto.UserLoginReqDto;
import ssafy.E207.domain.user.dto.UserSaveReqDto;
import ssafy.E207.domain.user.entity.User;
import ssafy.E207.domain.user.service.UserService;
import ssafy.E207.global.jwt.JwtTokenProvider;

@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;
    private final JwtTokenProvider jwtTokenProvider;

    @PostMapping("/create")
    public ResponseEntity<?> userCreate(@RequestBody UserSaveReqDto userSaveReqDto){
        User user = userService.create(userSaveReqDto);
        return new ResponseEntity<>(user.getId(), HttpStatus.CREATED);
    }

    @PostMapping("/login")
    public ResponseEntity<?> doLogin(@RequestBody UserLoginReqDto userLoginReqDto){
        User user = userService.login(userLoginReqDto);


        // 일치할 경우 access토큰 발행
        String jwtToken = jwtTokenProvider.createToken(user.getId(), user.getEmail(), user.getRole().toString());
        Map<String, Object> loginInfo = new HashMap<>();
        loginInfo.put("id", user.getId());
        loginInfo.put("token", jwtToken);
        return new ResponseEntity<>(loginInfo, HttpStatus.OK);
    }

    // jwt 테스트용(TODO: 나중에 삭제해야 함)
    @GetMapping("/list")
    public ResponseEntity<?> userList(){
        List<UserListResDto> dtos = userService.findAll();
        return new ResponseEntity<>(dtos, HttpStatus.OK);
    }

}