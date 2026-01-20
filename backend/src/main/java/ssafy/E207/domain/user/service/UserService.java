package ssafy.E207.domain.user.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import ssafy.E207.domain.user.dto.UserListResDto;
import ssafy.E207.domain.user.dto.UserLoginReqDto;
import ssafy.E207.domain.user.dto.UserSaveReqDto;
import ssafy.E207.domain.user.entity.User;
import ssafy.E207.domain.user.repository.UserRepository;

@Service
@Transactional
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public User create(UserSaveReqDto userSaveReqDto) {
        if (userRepository.findByEmail(userSaveReqDto.getEmail()).isPresent()) {
            throw new IllegalArgumentException("이미 존재하는 이메일입니다.");
        }

        User newUser = User.builder()
                .nickname(userSaveReqDto.getName())
                .email(userSaveReqDto.getEmail())
                .password(passwordEncoder.encode(userSaveReqDto.getPassword()))
                .build();
        User user = userRepository.save(newUser);

        return user;
    }

    public User login(UserLoginReqDto userLoginReqDto){
        User user = userRepository.findByEmail(userLoginReqDto.getEmail()).orElseThrow(()->new EntityNotFoundException("존재하지 않는 이메일입니다."));
        if(!passwordEncoder.matches(userLoginReqDto.getPassword(), user.getPassword())){
            throw new IllegalArgumentException("비밀번호가 일치하지 않습니다.");
        }
        return user;
    }

    // 테스트용
    public List<UserListResDto> findAll(){
        List<User> users = userRepository.findAll();
        List<UserListResDto> userListResDtos = new ArrayList<>();
        for (User m : users){
            UserListResDto userListResDto = new UserListResDto();
            userListResDto.setId(m.getId());
            userListResDto.setEmail(m.getEmail());
            userListResDto.setName(m.getNickname());
            userListResDtos.add(userListResDto);
        }
        return userListResDtos;
    }
}