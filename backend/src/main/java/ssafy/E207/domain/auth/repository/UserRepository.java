package ssafy.E207.domain.auth.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ssafy.E207.domain.auth.entity.User;
import ssafy.E207.global.common.enums.OAuthProvider;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    /**
     * OAuth 제공자와 ID로 사용자 조회.
     *
     * @param oauthProvider OAuth 제공자 (KAKAO, GOOGLE 등)
     * @param oauthId       OAuth 제공자 측의 사용자 식별자
     * @return 사용자 엔티티 (Optional)
     */
    Optional<User> findByOauthProviderAndOauthId(OAuthProvider oauthProvider, String oauthId);

    /**
     * 닉네임 중복 여부 확인.
     *
     * @param nickname 확인할 닉네임
     * @return 중복 시 true, 사용 가능 시 false
     */
    boolean existsByNickname(String nickname);

	// TODO: application.yml 복구시 삭제
	/**
	 * 닉네임으로 찾기.
	 *
	 * @param nickname 사용자 닉네임
	 * @return 사용자 엔티티(Optional)
	 */
	Optional<User> findByNickname(String nickname);
}
