package io.github.turom.quotes.auth

import io.github.turom.quotes.ALLOWED_EMAIL
import io.github.turom.quotes.ALLOWED_EMAIL_WITH_CAPITALS
import io.github.turom.quotes.TestcontainersConfiguration
import no.nav.security.mock.oauth2.MockOAuth2Server
import no.nav.security.mock.oauth2.token.DefaultOAuth2TokenCallback
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT
import org.springframework.boot.test.system.CapturedOutput
import org.springframework.boot.test.system.OutputCaptureExtension
import org.springframework.boot.test.web.server.LocalServerPort
import org.springframework.context.annotation.Import
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import java.net.CookieManager
import java.net.HttpCookie
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpClient.Redirect
import java.net.http.HttpRequest
import java.net.http.HttpRequest.BodyPublishers.noBody
import java.net.http.HttpResponse
import java.net.http.HttpResponse.BodyHandlers
import java.util.Base64
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.minutes

/** The whole login over real HTTP, as a browser does it. A local server plays the role of Google. */
@Import(TestcontainersConfiguration::class)
// The tests use http://localhost, like the local development.
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = ["server.servlet.session.cookie.secure=false"])
class LoginTests(
    @LocalServerPort private val port: Int,
    @Autowired private val jdbc: JdbcTemplate,
) {
    private val cookies = CookieManager()
    private val browser =
        HttpClient
            .newBuilder()
            .cookieHandler(cookies)
            .followRedirects(Redirect.ALWAYS)
            .build()

    @Test
    fun `a user can log in`() {
        val end = logIn(email = ALLOWED_EMAIL)

        assertEquals("/admin", end)
        val me = send("/api/v1/auth/me")
        assertEquals(200, me.statusCode())
        assertEquals("""{"name":"Test Person"}""", me.body())
    }

    @Test
    fun `the case of an address does not matter`() {
        logIn(email = ALLOWED_EMAIL_WITH_CAPITALS.lowercase())

        assertEquals(200, send("/api/v1/auth/me").statusCode())
    }

    @Test
    fun `another Google account is refused`() {
        val end = logIn(email = "stranger@example.com")

        assertEquals("/login-error?code=FORBIDDEN", end)
        assertEquals(401, send("/api/v1/auth/me").statusCode())
    }

    @Test
    fun `an address that is not verified is refused`() {
        val end = logIn(email = ALLOWED_EMAIL, verified = false)

        assertEquals("/login-error?code=FORBIDDEN", end)
        assertEquals(401, send("/api/v1/auth/me").statusCode())
    }

    @Test
    fun `an answer from Google that we did not ask for is refused`() {
        val end = send("/api/v1/auth/callback/google?code=stolen&state=invented").uri()

        assertEquals("/login-error?code=UNAUTHENTICATED", end.pathAndQuery())
    }

    @Test
    fun `a login cancelled at Google is not a refused account`() {
        assertEquals("/login-error?code=UNAUTHENTICATED", comeBackWithError("access_denied"))
    }

    @Test
    @ExtendWith(OutputCaptureExtension::class)
    fun `an error in the URL cannot add a line to the logs`(output: CapturedOutput) {
        comeBackWithError("first%0D%0Asecond")

        assertContains(output.out, "Login failed: firstsecond")
    }

    @Test
    fun `an unknown provider is a private address like any other`() {
        assertEquals(401, send("/api/v1/auth/login/nope").statusCode())
        assertEquals(401, send("/api/v1/auth/login/").statusCode())
    }

    @Test
    fun `behind nginx, Google sends the browser back to the public address`() {
        // nginx sends this header only for https. See nginx.conf.
        assertContains(
            locationOfGoogle { header("X-Forwarded-Proto", "https") },
            "redirect_uri=https://localhost/api/v1/auth/callback/google",
        )
        assertContains(locationOfGoogle(), "redirect_uri=http://localhost:$port/api/v1/auth/callback/google")
    }

    @Test
    fun `the session gets a new ID at the login`() {
        locationOfGoogle()
        val before = cookie("SESSION").value

        logIn(email = ALLOWED_EMAIL)

        assertNotEquals(before, cookie("SESSION").value)
    }

    @Test
    fun `the login is protected by PKCE and a nonce`() {
        val location = locationOfGoogle()

        assertContains(location, "code_challenge_method=S256")
        assertContains(location, "nonce=")
    }

    @Test
    fun `the session cookie cannot be read by JavaScript`() {
        logIn(email = ALLOWED_EMAIL)

        assertTrue(cookie("SESSION").isHttpOnly)
    }

    @Test
    fun `the login lasts 30 days, in the database`() {
        logIn(email = ALLOWED_EMAIL)

        assertEquals(30.days.inWholeSeconds, cookie("SESSION").maxAge)
        assertEquals(30.days.inWholeSeconds, secondsOfSession())
    }

    @Test
    fun `a login that is not finished is soon forgotten`() {
        locationOfGoogle()

        assertEquals(30.minutes.inWholeSeconds, secondsOfSession())
    }

    @Test
    fun `logout ends the session`() {
        logIn(email = ALLOWED_EMAIL)
        val session = cookie("SESSION").value
        // The first call after the login gives the CSRF token.
        send("/api/v1/auth/me")
        val token = cookie("XSRF-TOKEN").value

        assertEquals(204, send("/api/v1/auth/logout") { POST(noBody()).header("X-XSRF-TOKEN", token) }.statusCode())

        // Even somebody who kept a copy of the cookie is out.
        val copy = request("/api/v1/auth/me") { header("Cookie", "SESSION=$session") }
        assertEquals(401, HttpClient.newHttpClient().send(copy, BodyHandlers.ofString()).statusCode())
    }

    @Test
    fun `logout needs the CSRF token`() {
        logIn(email = ALLOWED_EMAIL)

        assertEquals(403, send("/api/v1/auth/logout") { POST(noBody()) }.statusCode())
        assertEquals(200, send("/api/v1/auth/me").statusCode())
    }

    @Test
    fun `nobody is logged in without a session`() {
        assertEquals(401, send("/api/v1/auth/me").statusCode())
    }

    /** Opens the login, follows every redirection, and returns the path of the last page. */
    private fun logIn(
        email: String,
        verified: Boolean = true,
    ): String {
        val person = mapOf("email" to email, "email_verified" to verified, "name" to "Test Person")
        google.enqueueCallback(DefaultOAuth2TokenCallback(issuerId = ISSUER, claims = person))
        return send("/api/v1/auth/login/google").uri().pathAndQuery()
    }

    /** How long the session of the browser stays in the database without a request. */
    private fun secondsOfSession(): Long? {
        val id = Base64.getDecoder().decode(cookie("SESSION").value).decodeToString()
        return jdbc.queryForObject("select max_inactive_interval from spring_session where session_id = ?", Long::class.java, id)
    }

    /** Starts a login, then comes back as if Google had answered with this error. Returns the path of the last page. */
    private fun comeBackWithError(error: String): String {
        val state = locationOfGoogle().substringAfter("state=").substringBefore("&")
        return send("/api/v1/auth/callback/google?error=$error&state=$state").uri().pathAndQuery()
    }

    /** Where the login sends the browser, without going there. */
    private fun locationOfGoogle(customize: HttpRequest.Builder.() -> Unit = {}): String {
        val visitor = HttpClient.newBuilder().cookieHandler(cookies).build()
        val response = visitor.send(request("/api/v1/auth/login/google", customize), BodyHandlers.discarding())
        return response.headers().firstValue("Location").orElseThrow()
    }

    private fun send(
        path: String,
        customize: HttpRequest.Builder.() -> Unit = {},
    ): HttpResponse<String> = browser.send(request(path, customize), BodyHandlers.ofString())

    private fun request(
        path: String,
        customize: HttpRequest.Builder.() -> Unit = {},
    ): HttpRequest = HttpRequest.newBuilder(URI("http://localhost:$port$path")).apply(customize).build()

    private fun cookie(name: String): HttpCookie = cookies.cookieStore.cookies.last { it.name == name }

    private fun URI.pathAndQuery(): String = listOfNotNull(path, query).joinToString("?")

    private companion object {
        const val ISSUER = "google"
        val google = MockOAuth2Server().apply { start() }

        @JvmStatic
        @DynamicPropertySource
        fun googleAddresses(registry: DynamicPropertyRegistry) {
            val provider = "spring.security.oauth2.client.provider.google"
            registry.add("$provider.issuer-uri") { google.issuerUrl(ISSUER).toString() }
            registry.add("$provider.authorization-uri") { google.authorizationEndpointUrl(ISSUER).toString() }
        }

        @JvmStatic
        @AfterAll
        fun stopGoogle() {
            google.shutdown()
        }
    }
}
