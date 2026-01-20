package ssafy.E207.domain.auth.config;

import java.util.Arrays;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;


import lombok.RequiredArgsConstructor;
import ssafy.E207.global.jwt.JwtAuthFilter;

@RequiredArgsConstructor
@Configuration
public class SecurityConfigs {

	private final JwtAuthFilter jwtAuthFilter;

	@Bean
	public SecurityFilterChain myFilter(HttpSecurity httpSecurity) throws Exception {
		return httpSecurity
			.cors(cors -> cors.configurationSource(corsConfigurationSource()))
			.csrf(AbstractHttpConfigurer::disable) //csrf 비활성화
			.httpBasic(AbstractHttpConfigurer::disable) //HTTP Basic 비활성화
			.authorizeHttpRequests(auth -> auth
				.requestMatchers("/api/member/create", "/api/member/login", "/connect/**").permitAll()
				.requestMatchers("/connect/**", "/publish/**", "/topic/**").permitAll()
				.requestMatchers("/room/**").permitAll()
				.requestMatchers("/api/**").permitAll()
				.anyRequest().authenticated())

			.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // 세션 x
			.addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
			.build();
	}

	@Bean
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(Arrays.asList("https://localhost:3000"));
		configuration.setAllowedMethods(Arrays.asList("*")); //모든 HTTP 메서드 허용
		configuration.setAllowedHeaders(Arrays.asList("*")); //모든 헤더값 허용
		configuration.setAllowCredentials(true); //자격 증명 허용

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", configuration); //모든 url 패턴에 대해 cors 허용
		return source;
	}

	@Bean
	public PasswordEncoder makePassword() {
		return PasswordEncoderFactories.createDelegatingPasswordEncoder();
	}
}
