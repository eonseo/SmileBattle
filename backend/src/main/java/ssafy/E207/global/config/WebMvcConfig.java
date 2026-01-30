package ssafy.E207.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import lombok.RequiredArgsConstructor;
import ssafy.E207.global.logging.ElectronCheckLogger;

@Configuration
@RequiredArgsConstructor
public class WebMvcConfig implements WebMvcConfigurer {

	private final ElectronCheckLogger electronCheckLogger;

	@Override
	public void addInterceptors(InterceptorRegistry registry) {
		registry.addInterceptor(electronCheckLogger)
			.addPathPatterns("/**") // 모든 요청에 대해 일렉트론 앱인지 로그 찍기
			.excludePathPatterns("/auth/**", "/download/**"); // 로그인이나 앱 다운로드 경로는 제외 가능
	}
}