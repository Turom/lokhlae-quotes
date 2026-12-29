package io.github.turom.quotes.quote

import io.github.turom.quotes.TestcontainersConfiguration
import io.github.turom.quotes.backOfficeUser
import io.github.turom.quotes.error.ApiProblem
import io.github.turom.quotes.error.ErrorCode
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.data.repository.findByIdOrNull
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.test.web.servlet.request
import tools.jackson.databind.json.JsonMapper
import tools.jackson.module.kotlin.readValue
import java.time.Duration
import java.time.Instant
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * Adding, editing and deleting quotes.
 *
 * Not `@Transactional`, unlike [QuoteApiTests]: PostgreSQL checks an edit when the transaction ends, so it must really end.
 */
@Import(TestcontainersConfiguration::class)
@SpringBootTest
@AutoConfigureMockMvc
class QuoteAdminTests(
    @Autowired private val mvc: MockMvc,
    @Autowired private val quotes: QuoteRepository,
    @Autowired private val json: JsonMapper,
) {
    @AfterEach
    fun deleteEverything() {
        quotes.deleteAllInBatch()
    }

    @Test
    fun `a user adds a quote`() {
        val answer =
            post("""{"content": "Bonjour", "author": "Camille", "postedAt": "2020-02-14T12:30:00Z"}""").andExpect {
                status { isCreated() }
                content { json("""{"content": "Bonjour", "author": "Camille", "postedAt": "2020-02-14T12:30:00Z"}""") }
            }

        val created = quotes.findAll().single()
        answer.andExpect {
            header { string("Location", "/api/v1/quotes/${created.id}") }
            jsonPath("$.id") { value(created.id) }
        }
        assertEquals("Bonjour", created.content)
        assertEquals("Camille", created.author)
        assertEquals(Instant.parse("2020-02-14T12:30:00Z"), created.postedAt)
    }

    @Test
    fun `a new quote without a date takes the current one`() {
        post("""{"content": "Bonjour"}""").andExpect { status { isCreated() } }

        val age = Duration.between(quotes.findAll().single().postedAt, Instant.now())
        assertTrue(age.abs() < Duration.ofMinutes(1), "Unexpected age: $age")
    }

    @Test
    fun `an empty author means no author`() {
        listOf("""{"content": "a"}""", """{"content": "b", "author": null}""", """{"content": "c", "author": "  "}""").forEach {
            post(it).andExpect {
                status { isCreated() }
                jsonPath("$.author") { value(null) }
            }
        }
    }

    @Test
    fun `the spaces around the texts are removed, but not the line breaks inside`() {
        post("""{"content": " \n Un\nDeux \u00a0", "author": " Zoé "}""").andExpect { status { isCreated() } }

        val created = quotes.findAll().single()
        assertEquals("Un\nDeux", created.content)
        assertEquals("Zoé", created.author)
    }

    @Test
    fun `a user edits a quote, which keeps its ID`() {
        val id = save("Avant", author = "Camille")

        put(id, """{"content": "Après", "author": "Zoé", "postedAt": "2021-01-01T00:00:00Z"}""").andExpect {
            status { isOk() }
            content { json("""{"id": $id, "content": "Après", "author": "Zoé", "postedAt": "2021-01-01T00:00:00Z"}""") }
        }

        val edited = assertNotNull(quotes.findByIdOrNull(id))
        assertEquals("Après", edited.content)
        assertEquals("Zoé", edited.author)
        assertEquals(Instant.parse("2021-01-01T00:00:00Z"), edited.postedAt)
        assertEquals(1, quotes.count())
    }

    @Test
    fun `an edit without author removes it, and an edit without date keeps it`() {
        val id = save("Avant", author = "Camille")

        put(id, """{"content": "Après"}""").andExpect { status { isOk() } }

        val edited = assertNotNull(quotes.findByIdOrNull(id))
        assertNull(edited.author)
        assertEquals(DATE, edited.postedAt)
    }

    @Test
    fun `the search finds the new text of an edited quote`() {
        val id = save("Avant")

        put(id, """{"content": "Après"}""")

        assertEquals(listOf(id), search("apres"))
        assertEquals(emptyList(), search("avant"))
    }

    @Test
    fun `a user deletes a quote`() {
        val id = save("À supprimer")
        val other = save("À garder")

        send(HttpMethod.DELETE, "/$id").andExpect {
            status { isNoContent() }
            content { string("") }
        }

        assertEquals(listOf(other), quotes.findAll().map { it.id })
    }

    @Test
    fun `the ID of a deleted quote is not used again`() {
        val id = save("À supprimer")
        send(HttpMethod.DELETE, "/$id")

        assertNotEquals(id, save("Nouvelle"))
    }

    @Test
    fun `a quote that does not exist cannot be edited or deleted`() {
        listOf(put(999999, """{"content": "Bonjour"}"""), send(HttpMethod.DELETE, "/999999")).forEach {
            it.andExpect {
                status { isNotFound() }
                jsonPath("$.code") { value("QUOTE_NOT_FOUND") }
            }
        }
    }

    @Test
    fun `an invalid field is named in the answer`() {
        val invalid =
            mapOf(
                """{}""" to listOf("content"),
                """{"content": null}""" to listOf("content"),
                """{"content": ""}""" to listOf("content"),
                """{"content": " \n\u00a0\u202f\u0085"}""" to listOf("content"),
                """{"content": "a\u0000b"}""" to listOf("content"),
                """{"content": "${"a".repeat(2001)}"}""" to listOf("content"),
                """{"content": "a", "author": "a\u0000b"}""" to listOf("author"),
                """{"content": "a", "author": "${"a".repeat(101)}"}""" to listOf("author"),
                """{"content": "a", "postedAt": "hier"}""" to listOf("postedAt"),
                """{"content": "a", "postedAt": "${Instant.now() + Duration.ofDays(1)}"}""" to listOf("postedAt"),
                """{"content": "", "author": "${"a".repeat(101)}"}""" to listOf("author", "content"),
            )
        val id = save("Avant")

        invalid.forEach { (body, fields) ->
            listOf(post(body), put(id, body)).forEach {
                val answer = it.andReturn().response
                val problem = json.readValue<ApiProblem>(answer.contentAsByteArray)
                assertEquals(400, answer.status, body)
                assertEquals(ErrorCode.INVALID_REQUEST, problem.code, body)
                assertEquals(fields, problem.invalidFields, body)
            }
        }
        assertEquals(listOf("Avant"), quotes.findAll().map { it.content })
    }

    @Test
    fun `a body that is not JSON has no field to name`() {
        post("""{"content": """).andExpect {
            status { isBadRequest() }
            jsonPath("$.code") { value("INVALID_REQUEST") }
            jsonPath("$.invalidFields") { doesNotExist() }
        }
    }

    @Test
    fun `a value that only PostgreSQL refuses is an invalid request, not a bug`() {
        val body = """{"content": "a", "postedAt": "-100000-01-01T00:00:00Z"}"""
        val id = save("Avant")

        listOf(post(body), put(id, body)).forEach {
            it.andExpect {
                status { isBadRequest() }
                jsonPath("$.code") { value("INVALID_REQUEST") }
            }
        }
    }

    @Test
    fun `half of an emoji does not break the server`() {
        // An emoji is two characters for JavaScript, so a text cut in the wrong place can end with the first one.
        val status =
            post("""{"content": "a \ud83d"}""")
                .andReturn()
                .response.status

        assertTrue(status in listOf(201, 400), "Unexpected status: $status")
    }

    @Test
    fun `only a user can change the quotes`() {
        val id = save("Intouchable")
        val body = """{"content": "Changée"}"""
        val requests = listOf(HttpMethod.POST to "", HttpMethod.PUT to "/$id", HttpMethod.DELETE to "/$id")

        requests.forEach { (method, path) ->
            // Nobody is logged in.
            mvc
                .request(method, PATH + path) {
                    with(csrf())
                    contentType = MediaType.APPLICATION_JSON
                    content = body
                }.andExpect { status { isUnauthorized() } }
            // The address left the list, but the session is still open.
            mvc
                .request(method, PATH + path) {
                    with(csrf())
                    with(backOfficeUser("former.user@example.com"))
                    contentType = MediaType.APPLICATION_JSON
                    content = body
                }.andExpect { status { isForbidden() } }
            // Another website uses the cookie of a user, but does not know the CSRF token.
            mvc
                .request(method, PATH + path) {
                    with(backOfficeUser())
                    contentType = MediaType.APPLICATION_JSON
                    content = body
                }.andExpect { status { isForbidden() } }
        }
        assertEquals(listOf("Intouchable"), quotes.findAll().map { it.content })
    }

    private fun post(body: String): ResultActionsDsl = send(HttpMethod.POST, "", body)

    private fun put(
        id: Long,
        body: String,
    ): ResultActionsDsl = send(HttpMethod.PUT, "/$id", body)

    private fun send(
        method: HttpMethod,
        path: String,
        body: String? = null,
    ): ResultActionsDsl =
        mvc.request(method, PATH + path) {
            with(csrf())
            with(backOfficeUser())
            contentType = MediaType.APPLICATION_JSON
            content = body
        }

    private fun search(text: String): List<Long> {
        val answer = mvc.request(HttpMethod.GET, PATH) { param("search", text) }.andReturn().response
        return json.readValue<QuoteList>(answer.contentAsByteArray).quotes.map { it.id }
    }

    private fun save(
        content: String,
        author: String? = null,
    ): Long = requireNotNull(quotes.save(Quote(content, author, DATE)).id)

    private companion object {
        const val PATH = "/api/v1/quotes"
        val DATE: Instant = Instant.parse("2020-01-01T00:00:00Z")
    }
}
