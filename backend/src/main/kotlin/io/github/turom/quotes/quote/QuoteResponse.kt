package io.github.turom.quotes.quote

import java.time.Instant

/** What the API sends. Separate from [Quote], so a new column is never published by accident. */
data class QuoteResponse(
    val id: Long,
    val content: String,
    val postedAt: Instant,
)

/** One part of the list. [next] is the ID to send back as `after` to get the following part. It is null at the end. */
data class QuoteList(
    val quotes: List<QuoteResponse>,
    val next: Long?,
)

fun Quote.toResponse(): QuoteResponse = QuoteResponse(
    id = requireNotNull(this.id) { "The quote is not saved yet" },
    content = this.content,
    postedAt = this.postedAt,
)
