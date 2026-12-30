package io.github.turom.quotes.quote

import io.github.turom.quotes.TestcontainersConfiguration
import org.hamcrest.Matchers.contains
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.data.repository.findByIdOrNull
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.test.web.servlet.get
import org.springframework.transaction.annotation.Transactional
import tools.jackson.databind.json.JsonMapper
import tools.jackson.module.kotlin.readValue
import java.time.Instant
import kotlin.test.assertEquals

/** `@Transactional` undoes the changes after each test, so every test starts without quotes. */
@Import(TestcontainersConfiguration::class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class QuoteApiTests(
    @Autowired private val mvc: MockMvc,
    @Autowired private val quotes: QuoteRepository,
    @Autowired private val json: JsonMapper,
) {
    @Test
    fun `a quote is found by its ID`() {
        val id = save("Bonjour", "2020-02-14T12:30:00Z")

        mvc.get("/api/v1/quotes/$id").andExpect {
            status { isOk() }
            content { json("""{"id": $id, "content": "Bonjour", "postedAt": "2020-02-14T12:30:00Z"}""") }
        }
    }

    @Test
    fun `a quote has an author when it is known`() {
        val signed = save("Bonjour", author = "Camille")
        val unsigned = save("Bonsoir")

        mvc.get("/api/v1/quotes/$signed").andExpect { jsonPath("$.author") { value("Camille") } }
        // Sent as null, not left out.
        mvc.get("/api/v1/quotes/$unsigned").andExpect { content { json("""{"author": null}""") } }
    }

    @Test
    fun `the random quote is not the one to avoid`() {
        val current = save("Déjà affichée")
        val other = save("Autre")

        repeat(20) {
            random(except = current).andExpect { jsonPath("$.id") { value(other) } }
        }
    }

    @Test
    fun `the only quote is returned even when it is the one to avoid`() {
        val only = save("Seule")

        random(except = only).andExpect { jsonPath("$.id") { value(only) } }
    }

    @Test
    fun `without a quote to avoid, every quote can come out`() {
        val ids = setOf(save("un"), save("deux"))

        val seen =
            List(50) {
                json
                    .readValue<QuoteResponse>(
                        mvc
                            .get("/api/v1/quotes/random")
                            .andReturn()
                            .response.contentAsByteArray,
                    ).id
            }

        assertEquals(ids, seen.toSet())
    }

    @Test
    fun `a random quote answers 404 when there is none`() {
        mvc.get("/api/v1/quotes/random").andExpect { status { isNotFound() } }
    }

    @Test
    fun `the list starts with the most recent date, not the last one added`() {
        save("récente", "2025-01-01T00:00:00Z")
        save("ancienne", "2019-01-01T00:00:00Z")

        assertEquals(listOf("récente", "ancienne"), readAll(size = 10))
    }

    @Test
    fun `following the list gives every quote once, even with equal dates`() {
        val sameDate = "2024-01-01T00:00:00.123456Z"
        listOf("a", "b", "c", "d", "e").forEach { save(it, sameDate) }

        assertEquals(listOf("e", "d", "c", "b", "a"), readAll(size = 2))
    }

    @Test
    fun `a quote added while scrolling does not repeat another one`() {
        save("un", "2021-01-01T00:00:00Z")
        save("deux", "2022-01-01T00:00:00Z")
        save("trois", "2023-01-01T00:00:00Z")
        val next = list("size=2").next

        save("quatre", "2024-01-01T00:00:00Z")

        assertEquals(listOf("un"), list("size=2&after=$next").quotes.map { it.content })
    }

    @Test
    fun `the list continues when the last quote received is deleted or edited`() {
        save("un", "2021-01-01T00:00:00Z")
        save("deux", "2022-01-01T00:00:00Z")
        val edited = save("trois", "2023-01-01T00:00:00Z")
        val afterEdited = list("size=1").next
        val deleted = save("quatre", "2024-01-01T00:00:00Z")
        val afterDeleted = list("size=1").next

        quotes.deleteById(deleted)
        assertEquals(listOf("trois", "deux", "un"), list("after=$afterDeleted").quotes.map { it.content })

        requireNotNull(quotes.findByIdOrNull(edited)).postedAt = Instant.parse("2020-01-01T00:00:00Z")
        assertEquals(listOf("deux", "un", "trois"), list("after=$afterEdited").quotes.map { it.content })
    }

    @Test
    fun `the list counts all the quotes, whatever the part or the search`() {
        listOf("un", "deux", "trois").forEach { save(it) }
        val next = list("size=2").next

        listOf("size=2", "size=2&after=$next", "search=deux", "search=introuvable").forEach {
            assertEquals(3, list(it).total, it)
        }
    }

    @Test
    fun `an invalid position in the list is refused`() {
        listOf("9", "abc", "_", "2024-01-01T00:00:00Z", "2024-01-01T00:00:00Z_", "hier_9", "-100000-01-01T00:00:00Z_9").forEach {
            mvc.get("/api/v1/quotes") { param("after", it) }.andExpect { status { isBadRequest() } }
        }
    }

    @Test
    fun `the search ignores case and accents`() {
        save("Être à l'heure")
        save("Autre chose")

        search("ETRE A").andExpect { jsonPath("$.quotes[*].content") { value(contains("Être à l'heure")) } }
    }

    @Test
    fun `the search accepts what a French keyboard writes differently`() {
        save("Mon cœur, c’est l’heure…")

        listOf("coeur", "cœur", "c'est l'heure", "heure...").forEach {
            search(it).andExpect { jsonPath("$.quotes.length()") { value(1) } }
        }
    }

    @Test
    fun `the search ignores punctuation and the spaces around it`() {
        // French puts a non-breaking space before some signs: the usual one (00A0) or the narrow one (202F).
        save("Il est mort\u00A0?")
        save("Il est mort\u202F?")
        save("Il est mort ?")
        save("Il est mort?")

        listOf("mort ?", "mort?", "mort\u00A0?", "«\u00A0Il est\u00A0» mort").forEach {
            search(it).andExpect { jsonPath("$.quotes.length()") { value(4) } }
        }
    }

    @Test
    fun `a search without any letter or digit finds nothing`() {
        save("Tout va bien\u00A0? 😂")

        listOf("?", "%", "_", "😂").forEach {
            search(it).andExpect { jsonPath("$.quotes.length()") { value(0) } }
        }
    }

    @Test
    fun `the search finds a quote by its text or its author`() {
        save("Le fromage est dans le tiroir", author = "Zoé")
        save("Zoe a perdu le fromage")

        search("zoé").andExpect { jsonPath("$.quotes.length()") { value(2) } }
        search("fromage").andExpect { jsonPath("$.quotes.length()") { value(2) } }
        // The end of the text followed by the author is not a match.
        search("tiroir zoé").andExpect { jsonPath("$.quotes.length()") { value(0) } }
    }

    @Test
    fun `the database refuses a quote without any visible character`() {
        assertThrows<DataIntegrityViolationException> { save(" \n\t ") }
    }

    @Test
    fun `the database refuses an author without any visible character`() {
        assertThrows<DataIntegrityViolationException> { save("Bonjour", author = " ") }
    }

    private fun save(
        content: String,
        postedAt: String = "2020-01-01T00:00:00Z",
        author: String? = null,
    ): Long = requireNotNull(quotes.save(Quote(content, author, Instant.parse(postedAt))).id)

    private fun random(except: Long): ResultActionsDsl = mvc.get("/api/v1/quotes/random?except=$except")

    private fun search(text: String): ResultActionsDsl = mvc.get("/api/v1/quotes") { param("search", text) }

    private fun list(parameters: String): QuoteList =
        json.readValue(
            mvc
                .get("/api/v1/quotes?$parameters")
                .andReturn()
                .response.contentAsByteArray,
        )

    /** Scrolls to the end, like the page will do. */
    private fun readAll(size: Int): List<String> {
        val parts = generateSequence(list("size=$size")) { part -> part.next?.let { list("size=$size&after=$it") } }
        return parts.flatMap { it.quotes }.map { it.content }.toList()
    }
}
