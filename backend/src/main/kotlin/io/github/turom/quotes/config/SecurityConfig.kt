package io.github.turom.quotes.config

import io.github.turom.quotes.auth.NOT_A_USER
import io.github.turom.quotes.auth.UserService
import io.github.turom.quotes.error.ErrorCode
import jakarta.servlet.DispatcherType
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.authorization.AuthorizationDecision
import org.springframework.security.authorization.AuthorizationManager
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.annotation.web.invoke
import org.springframework.security.core.AuthenticationException
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import org.springframework.security.web.AuthenticationEntryPoint
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.access.intercept.RequestAuthorizationContext
import org.springframework.security.web.authentication.AuthenticationFailureHandler
import org.springframework.security.web.authentication.AuthenticationSuccessHandler
import org.springframework.security.web.firewall.StrictHttpFirewall
import org.springframework.security.web.savedrequest.NullRequestCache
import org.springframework.security.web.util.matcher.DispatcherTypeRequestMatcher
import java.time.Duration

/**
 * Every request goes through this filter chain before it reaches a controller.
 */
@Configuration
@EnableWebSecurity
class SecurityConfig(
    private val userService: UserService,
) {
    @Bean
    fun securityFilterChain(
        http: HttpSecurity,
        clients: ClientRegistrationRepository,
    ): SecurityFilterChain {
        http {
            authorizeHttpRequests {
                // Tomcat builds error responses in a second, internal request. If it needed a login,
                // a refused request (403) would reach the client as 401.
                authorize(DispatcherTypeRequestMatcher(DispatcherType.ERROR), permitAll)
                authorize(HttpMethod.GET, "/actuator/health/**", permitAll)
                // Everyone can read the quotes. Changing them is not open, because only GET is listed.
                authorize(HttpMethod.GET, "/api/v1/quotes/**", permitAll)
                // Deny by default: a new endpoint stays private until a rule opens it.
                // Everything that is not listed above is for the users.
                authorize(anyRequest, usersOnly)
            }
            // The login with Google. The paths start with /api, because nginx forwards nothing else.
            oauth2Login {
                // GET /api/v1/auth/login/google sends the browser to Google…
                authorizationEndpoint {
                    authorizationRequestResolver =
                        KnownProvidersOnly(clients, DefaultOAuth2AuthorizationRequestResolver(clients, LOGIN_PATH))
                }
                // … and Google sends it back here. application.yaml and the Google console contain this path too.
                redirectionEndpoint { baseUri = "/api/v1/auth/callback/*" }
                // Ours: inside these braces, `userService` alone is a property of Spring Security.
                userInfoEndpoint { oidcUserService = this@SecurityConfig.userService }
                authenticationSuccessHandler =
                    AuthenticationSuccessHandler { request, response, _ ->
                        // Until here, the session is short: anybody can start a login and never finish it.
                        request.session.maxInactiveInterval = LOGIN_DURATION.toSeconds().toInt()
                        response.sendRedirect(BACK_OFFICE_PATH)
                    }
                authenticationFailureHandler =
                    AuthenticationFailureHandler { _, response, error ->
                        response.sendRedirect("$LOGIN_ERROR_PATH?code=${loginErrorCode(error)}")
                    }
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

    /** Nobody logged in gives 401. Somebody who is no longer in the list gives 403. */
    private val usersOnly =
        AuthorizationManager<RequestAuthorizationContext> { authentication, _ ->
            val user = authentication.get()?.principal as? OidcUser
            AuthorizationDecision(user != null && userService.isUser(user))
        }

    /** FORBIDDEN when Google knows the person but they may not log in. The page `/login-error` explains it. */
    private fun loginErrorCode(error: AuthenticationException): ErrorCode =
        if (error is OAuth2AuthenticationException && error.error.errorCode == NOT_A_USER) {
            ErrorCode.FORBIDDEN
        } else {
            logger.warn("Login failed: {}", reason(error))
            ErrorCode.UNAUTHENTICATED
        }

    /** Only the code. It can come from the URL, so without its other characters nobody can add false lines to the logs. */
    private fun reason(error: AuthenticationException): String {
        val code = (error as? OAuth2AuthenticationException)?.error?.errorCode ?: error.javaClass.simpleName
        return code.replace(Regex("[^A-Za-z0-9_-]"), "").take(100)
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

    private companion object {
        val LOGIN_DURATION: Duration = Duration.ofDays(30)

        const val LOGIN_PATH = "/api/v1/auth/login"

        // Pages of the frontend, declared in `app.paths.ts`.
        const val BACK_OFFICE_PATH = "/admin"
        const val LOGIN_ERROR_PATH = "/login-error"

        val logger: Logger = LoggerFactory.getLogger(SecurityConfig::class.java)
    }
}

/**
 * Spring Security answers 500 to `/api/v1/auth/login/<unknown>`. Here it ignores this address,
 * which is then private like any other without a rule: 401.
 */
private class KnownProvidersOnly(
    private val clients: ClientRegistrationRepository,
    private val spring: OAuth2AuthorizationRequestResolver,
) : OAuth2AuthorizationRequestResolver by spring {
    override fun resolve(request: HttpServletRequest): OAuth2AuthorizationRequest? {
        val provider = request.requestURI.substringAfterLast('/')
        return if (provider.isNotEmpty() && clients.findByRegistrationId(provider) != null) spring.resolve(request) else null
    }
}
