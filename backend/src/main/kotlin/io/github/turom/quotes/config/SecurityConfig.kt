package io.github.turom.quotes.config

import jakarta.servlet.DispatcherType
import jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.annotation.web.invoke
import org.springframework.security.web.AuthenticationEntryPoint
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.firewall.StrictHttpFirewall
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
                // Everyone can read the quotes. Changing them is not open, because only GET is listed.
                authorize(HttpMethod.GET, "/api/v1/quotes/**", permitAll)
                // Deny by default: a new endpoint stays private until a rule opens it.
                authorize(anyRequest, authenticated)
            }
            // Remembering a refused page only helps login redirects, and opens a session for every visitor.
            requestCache { requestCache = NullRequestCache() }
            exceptionHandling {
                // An API answers 401. It does not redirect to a login page.
                authenticationEntryPoint = AuthenticationEntryPoint { _, response, _ -> response.sendError(SC_UNAUTHORIZED) }
            }
        }
        // Sends the CSRF token in a cookie that Angular reads and returns in a header.
        // The Kotlin DSL has no spa() yet, so this line uses the Java one.
        http.csrf { it.spa() }
        return http.build()
    }

    /**
     * Spring Security's filter against malformed requests, which runs before everything else.
     * By default it accepts any parameter value. PostgreSQL fails on the null character, so refuse it here.
     */
    @Bean
    fun httpFirewall(): StrictHttpFirewall =
        StrictHttpFirewall().apply {
            setAllowedParameterValues { value -> '\u0000' !in value }
        }
}
