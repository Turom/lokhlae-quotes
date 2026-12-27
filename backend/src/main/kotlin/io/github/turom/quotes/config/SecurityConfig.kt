package io.github.turom.quotes.config

import jakarta.servlet.DispatcherType
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.annotation.web.invoke
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.HttpStatusEntryPoint
import org.springframework.security.web.savedrequest.NullRequestCache
import org.springframework.security.web.util.matcher.DispatcherTypeRequestMatcher

/**
 * Every request goes through this filter chain before it reaches a controller.
 */
@Configuration
@EnableWebSecurity
class SecurityConfig {

    @Bean
    fun securityFilterChain(http: HttpSecurity): SecurityFilterChain {
        http {
            authorizeHttpRequests {
                // Tomcat builds error responses in a second, internal request. If it needed a login,
                // a refused request (403) would reach the client as 401.
                authorize(DispatcherTypeRequestMatcher(DispatcherType.ERROR), permitAll)
                authorize(HttpMethod.GET, "/actuator/health/**", permitAll)
                // Deny by default: a new endpoint stays private until a rule opens it.
                authorize(anyRequest, authenticated)
            }
            // Remembering a refused page only helps login redirects, and opens a session for every visitor.
            requestCache { requestCache = NullRequestCache() }
            exceptionHandling {
                // An API answers 401. It does not redirect to a login page.
                authenticationEntryPoint = HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)
            }
        }
        // Sends the CSRF token in a cookie that Angular reads and returns in a header.
        // The Kotlin DSL has no spa() yet, so this line uses the Java one.
        http.csrf { it.spa() }
        return http.build()
    }
}
