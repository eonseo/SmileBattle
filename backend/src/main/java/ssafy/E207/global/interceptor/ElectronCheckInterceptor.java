package ssafy.E207.global.interceptor;

import java.nio.file.AccessDeniedException;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class ElectronCheckInterceptor implements HandlerInterceptor {
	@Override
	public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws
		AccessDeniedException {
		String userAgent = request.getHeader("User-Agent");

		// User-Agent에 "Electron"이 포함되어 있는지 검사
		if (userAgent == null || !userAgent.contains("Electron")) {
			System.out.println("is not electron app");
		}else{
			System.out.println("is electron app");
		}
		return true;
	}
}