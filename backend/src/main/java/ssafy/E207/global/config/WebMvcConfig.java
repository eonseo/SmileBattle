package ssafy.E207.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import lombok.RequiredArgsConstructor;
import ssafy.E207.global.interceptor.ElectronCheckInterceptor;

@Configuration
@RequiredArgsConstructor
public class WebMvcConfig implements WebMvcConfigurer {

	private final ElectronCheckInterceptor electronCheckInterceptor;

	@Override
	public void addInterceptors(InterceptorRegistry registry) {
		registry.addInterceptor(electronCheckInterceptor)
			.addPathPatterns("/**") // 모든 API 요청에 대해 검사 실행
			.excludePathPatterns("/api/auth/**", "/api/download/**"); // 로그인이나 앱 다운로드 경로는 제외 가능
	}
}