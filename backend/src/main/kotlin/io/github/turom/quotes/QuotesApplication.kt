package io.github.turom.quotes

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration

// Without this exclusion, Spring Boot creates a default user and prints its password in the logs.
@SpringBootApplication(exclude = [UserDetailsServiceAutoConfiguration::class])
class QuotesApplication

fun main(args: Array<String>) {
    runApplication<QuotesApplication>(*args)
}
