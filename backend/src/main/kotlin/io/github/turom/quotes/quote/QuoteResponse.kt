package io.github.turom.quotes.quote

import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.media.Schema.RequiredMode
import java.time.Instant

/** What the API sends. Separate from [Quote], so a new column is never published by accident. */
data class QuoteResponse(
    val id: Long,
    val content: String,
    // Always sent, even when it is null. Otherwise the contract says that it can be missing.
    @get:Schema(requiredMode = RequiredMode.REQUIRED)
    val author: String?,
    val postedAt: Instant,
)

/**
 * One part of the list. [next] is the text to send back as `after` to get the following part. It is null at the end.
 * [total] counts all the quotes of the site, not only the ones that match the search.
 */
data class QuoteList(
    val quotes: List<QuoteResponse>,
    @get:Schema(requiredMode = RequiredMode.REQUIRED)
    val next: String?,
    val total: Long,
)

fun Quote.toResponse(): QuoteResponse =
    QuoteResponse(
        id = this.savedId(),
        content = this.content,
        author = this.author,
        postedAt = this.postedAt,
    )

fun Quote.toListPosition(): ListPosition =
    ListPosition(
        postedAt = this.postedAt,
        id = this.savedId(),
    )

private fun Quote.savedId(): Long = requireNotNull(this.id) { "The quote is not saved yet" }
