package io.github.turom.quotes.error

import io.github.turom.quotes.TestcontainersConfiguration
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT
import org.springframework.boot.test.context.TestComponent
import org.springframework.boot.test.web.server.LocalServerPort
import org.springframework.context.annotation.Import
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController
import tools.jackson.databind.DeserializationFeature
import tools.jackson.databind.json.JsonMapper
import tools.jackson.module.kotlin.readValue
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpRequest.BodyPublishers.noBody
import java.net.http.HttpResponse.BodyHandlers
import kotlin.test.assertEquals
import kotlin.test.assertFalse

/** Every error has the same format and a code. Uses real HTTP, because Tomcat takes part in some of them. */
@Import(TestcontainersConfiguration::class, ErrorTests.BrokenController::class)
@SpringBootTest(webEnvironment = RANDOM_PORT)
class ErrorTests(
    @LocalServerPort private val port: Int,
    @Autowired json: JsonMapper,
) {
    private val strictJson: JsonMapper = json.rebuild().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build()

    @TestComponent
    @RestController
    class BrokenController {
        @GetMapping("/api/v1/quotes/broken")
        fun broken(): String = error("secret detail")
    }

    @Test
    fun `a quote that does not exist`() {
        assertError(404, "QUOTE_NOT_FOUND", "GET", "/api/v1/quotes/999999")
    }

    @Test
    fun `a parameter outside its limits`() {
        assertError(400, "INVALID_REQUEST", "GET", "/api/v1/quotes?size=101")
    }

    @Test
    fun `a null character, which PostgreSQL refuses`() {
        assertError(400, "INVALID_REQUEST", "GET", "/api/v1/quotes?search=a%00b")
    }

    @Test
    fun `a parameter of the wrong type`() {
        assertError(400, "INVALID_REQUEST", "GET", "/api/v1/quotes/abc")
    }

    @Test
    fun `a page that needs a login`() {
        assertError(401, "UNAUTHENTICATED", "GET", "/api/v1/anything")
    }

    @Test
    fun `a write without a CSRF token`() {
        assertError(403, "FORBIDDEN", "POST", "/api/v1/quotes")
    }

    @Test
    fun `a bug does not publish its details`() {
        val body = assertError(500, "INTERNAL_ERROR", "GET", "/api/v1/quotes/broken")

        assertFalse("secret detail" in body)
    }

    private fun assertError(
        status: Int,
        code: String,
        method: String,
        path: String,
    ): String {
        val request = HttpRequest.newBuilder(URI("http://localhost:$port$path")).method(method, noBody()).build()
        val response = HttpClient.newHttpClient().send(request, BodyHandlers.ofString())

        assertEquals(status, response.statusCode())
        assertEquals("application/problem+json", response.headers().firstValue("Content-Type").orElse(null))
        // Fails if the answer holds a field that the contract does not announce, or misses a required one.
        val problem = strictJson.readValue<ApiProblem>(response.body())
        assertEquals(status, problem.status)
        assertEquals(code, problem.code.name)
        return response.body()
    }
}
