package io.github.turom.quotes

import org.junit.jupiter.api.Test
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT
import org.springframework.boot.test.web.server.LocalServerPort
import org.springframework.context.annotation.Import
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpRequest.BodyPublishers.noBody
import java.net.http.HttpResponse
import java.net.http.HttpResponse.BodyHandlers
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** Uses real HTTP, because the error handling of the real server is part of what is tested. */
@Import(TestcontainersConfiguration::class)
@SpringBootTest(webEnvironment = RANDOM_PORT)
class SecurityTests(
    @LocalServerPort private val port: Int,
) {
    private val client = HttpClient.newHttpClient()

    @Test
    fun `health is public`() {
        assertEquals(200, send("/actuator/health/readiness").statusCode())
    }

    @Test
    fun `an endpoint without a rule is private`() {
        assertEquals(401, send("/api/v1/anything").statusCode())
    }

    @Test
    fun `an anonymous visitor does not open a session`() {
        val cookies = send("/api/v1/anything").headers().allValues("Set-Cookie")

        assertTrue(cookies.none { it.startsWith("JSESSIONID") }, "Unexpected session in $cookies")
    }

    @Test
    fun `a write without a CSRF token is refused`() {
        assertEquals(403, send("/api/v1/anything") { POST(noBody()) }.statusCode())
    }

    @Test
    fun `a CSRF token does not replace a login`() {
        // What Angular does: it copies the cookie into a header.
        val response =
            send("/api/v1/anything") {
                POST(noBody()).header("Cookie", "XSRF-TOKEN=test").header("X-XSRF-TOKEN", "test")
            }

        assertEquals(401, response.statusCode())
    }

    private fun send(
        path: String,
        customize: HttpRequest.Builder.() -> Unit = {},
    ): HttpResponse<String> {
        val request = HttpRequest.newBuilder(URI("http://localhost:$port$path")).apply(customize).build()
        return client.send(request, BodyHandlers.ofString())
    }
}
