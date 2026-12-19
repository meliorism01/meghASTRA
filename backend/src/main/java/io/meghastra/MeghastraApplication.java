package io.meghastra;

import java.util.concurrent.Executor;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@SpringBootApplication
@EnableAsync
public class MeghastraApplication {
  public static void main(String[] args) {
    SpringApplication.run(MeghastraApplication.class, args);
  }

  @Bean(name = "websiteAuditExecutor")
  public Executor websiteAuditExecutor() {
    ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
    executor.setCorePoolSize(2);
    executor.setMaxPoolSize(6);
    executor.setQueueCapacity(50);
    executor.setThreadNamePrefix("web-intel-");
    executor.initialize();
    return executor;
  }
}
