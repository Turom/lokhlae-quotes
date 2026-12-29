package io.github.turom.quotes.quote

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.PastOrPresent
import jakarta.validation.constraints.Size
import java.time.Instant

/**
 * What a user sends to add or edit a quote. Without an `id`: PostgreSQL chooses it, and an edit takes it from the path.
 *
 * [io.github.turom.quotes.config.TextDeserializer] has already removed the spaces around the texts.
 */
data class QuoteRequest(
    @field:NotBlank
    @field:Size(max = 2000)
    val content: String,
    /** Missing, null or empty when it is not known. */
    @field:Size(max = 100)
    val author: String? = null,
    /** Without it, a new quote takes the current time, and an edited one keeps its date. */
    @field:PastOrPresent
    val postedAt: Instant? = null,
) {
    /** The database has only one way to say that there is no author. */
    fun authorOrNull(): String? = author?.ifEmpty { null }
}
