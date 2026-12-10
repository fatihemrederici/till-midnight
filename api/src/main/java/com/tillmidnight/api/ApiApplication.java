package com.tillmidnight.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

// Tells Spring this is the main class and to configure the rest itself.
@SpringBootApplication
public class ApiApplication {

    public static void main(String[] args) {
        // Starts Spring Boot and the web server.
        SpringApplication.run(ApiApplication.class, args);
    }
}
