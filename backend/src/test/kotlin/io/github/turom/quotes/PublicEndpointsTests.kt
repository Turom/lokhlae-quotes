package io.github.turom.quotes

import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT
import org.springframework.boot.test.web.server.LocalServerPort
import org.springframework.context.annotation.Import
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.session.Session
import org.springframework.session.SessionRepository
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpRequest.BodyPublishers.noBody
import java.net.http.HttpResponse.BodyHandlers.discarding
import java.time.Duration
import java.util.Base64
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals

/**
 * Every endpoint that works without a login, and the page that calls it.
 *
 * KEEP IT UP TO DATE WITH THE PAGES OF THE FRONTEND (`app.paths.ts` and `app.routes.ts`): when a public page is added,
 * renamed or calls something else, change this list too. A test below fails when an endpoint is missing from it,
 * but nothing checks the names of the pages.
 */
private val PUBLIC_ENDPOINTS =
    mapOf(
        "GET /api/v1/quotes/random" to "home page, /",
        "GET /api/v1/quotes" to "list, /quotes",
        "GET /api/v1/quotes/{id}" to "page of a quote, /quotes/:quoteId",
        "GET /api/v1/quotes/{id}/preview" to "page of a quote too, but called by nginx for the link previews (nginx.conf)",
    )

/** The public pages must stay fast: the login may not cost them anything, not even for a user who is logged in. */
@Import(TestcontainersConfiguration::class)
// Real HTTP and not MockMvc, to count what really happens for one request.
@SpringBootTest(webEnvironment = RANDOM_PORT)
class PublicEndpointsTests(
    @LocalServerPort private val port: Int,
    @Autowired private val requestMappingHandlerMapping: RequestMappingHandlerMapping,
    @Autowired private val sessions: SessionRepository<out Session>,
    @Autowired private val jdbc: JdbcTemplate,
) {
    @Test
    fun `the list contains every public endpoint`() {
        val open = allEndpoints().filter { statusOf(it) !in listOf(401, 403) }

        assertEquals(PUBLIC_ENDPOINTS.keys.sorted(), open.sorted(), "Update PUBLIC_ENDPOINTS, at the top of this file.")
    }

    @Test
    fun `a public endpoint never looks at the session`() {
        val session = saveSession(sessions)
        assertEquals(YESTERDAY, lastUse())

        PUBLIC_ENDPOINTS.forEach { (endpoint, page) ->
            statusOf(endpoint, session)
            assertEquals(YESTERDAY, lastUse(), "$endpoint reads the session. It slows down: $page")
        }

        // The same check does see a private request.
        statusOf("GET /api/v1/auth/me", session)
        assertNotEquals(YESTERDAY, lastUse())
    }

    /** Asks Spring for the endpoints of all the controllers, such as `GET /api/v1/quotes/{id}`. */
    private fun allEndpoints(): List<String> =
        requestMappingHandlerMapping.handlerMethods.keys.flatMap { mapping ->
            val methods =
                mapping.methodsCondition.methods
                    .map { it.name }
                    .ifEmpty { listOf("GET") }
            methods.flatMap { method -> mapping.patternValues.map { path -> "$method $path" } }
        }

    private fun statusOf(
        endpoint: String,
        session: Session? = null,
    ): Int {
        val (method, path) = endpoint.split(" ")
        val cookies =
            listOfNotNull("XSRF-TOKEN=test", session?.let { "SESSION=" + Base64.getEncoder().encodeToString(it.id.toByteArray()) })
        val request =
            HttpRequest
                .newBuilder(URI("http://localhost:$port" + path.replace(Regex("\\{.*?}"), "1")))
                .method(method, noBody())
                .header("Cookie", cookies.joinToString("; "))
                // Without a CSRF token, a public POST would look private.
                .header("X-XSRF-TOKEN", "test")
                .build()
        return HttpClient.newHttpClient().use { it.send(request, discarding()).statusCode() }
    }

    /** Spring Session writes the time of each use, so an old time that stays proves that the session was not used. */
    private fun <S : Session> saveSession(repository: SessionRepository<S>): Session {
        val session = repository.createSession()
        session.maxInactiveInterval = Duration.ofDays(30)
        repository.save(session)
        jdbc.update("update spring_session set last_access_time = ? where session_id = ?", YESTERDAY, session.id)
        return session
    }

    private fun lastUse(): Long? = jdbc.queryForObject("select max(last_access_time) from spring_session", Long::class.java)

    private companion object {
        val YESTERDAY: Long = System.currentTimeMillis() - 24 * 60 * 60 * 1000
    }
}
