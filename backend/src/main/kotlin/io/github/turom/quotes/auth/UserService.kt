package io.github.turom.quotes.auth

import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.oauth2.core.OAuth2Error
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import org.springframework.stereotype.Service

/** The reason of a refused login. Not ACCESS_DENIED, which Google sends when the person cancels. */
const val NOT_A_USER = "not_a_user"

/** The Google accounts that may use the back office. An empty list lets nobody in. */
@ConfigurationProperties("users")
data class UserProperties(
    val emails: List<String> = emptyList(),
)

/**
 * Google only says who somebody is. This class decides whether they may come in.
 * Spring Security calls it during the login, after it has checked Google's answer and before it opens the session.
 */
@Service
@EnableConfigurationProperties(UserProperties::class)
class UserService(
    private val users: UserProperties,
) : OAuth2UserService<OidcUserRequest, OidcUser> {
    private val google = OidcUserService()

    override fun loadUser(request: OidcUserRequest): OidcUser {
        val user = google.loadUser(request)
        if (!isUser(user)) throw OAuth2AuthenticationException(OAuth2Error(NOT_A_USER))
        return user
    }

    /** Asked at the login, then at every request: an address removed from the list loses its access at the next restart. */
    fun isUser(user: OidcUser): Boolean =
        // Without this check, somebody could create an account with the address of a user and never prove it.
        user.emailVerified == true && users.emails.any { it.equals(user.email, ignoreCase = true) }
}
