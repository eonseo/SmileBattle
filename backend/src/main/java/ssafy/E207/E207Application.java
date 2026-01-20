package ssafy.E207;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class E207Application {

	public static void main(String[] args) {
		SpringApplication.run(E207Application.class, args);
	}

}
