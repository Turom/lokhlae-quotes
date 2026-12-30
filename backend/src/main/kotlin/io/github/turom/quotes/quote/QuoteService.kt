package io.github.turom.quotes.quote

import io.github.turom.quotes.error.ApiException
import io.github.turom.quotes.error.ErrorCode
import org.springframework.data.repository.findByIdOrNull
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant

/**
 * Reads and changes the quotes. The controllers use it, never the repository.
 *
 * Each function that changes something is one transaction: everything in it is saved, or nothing.
 * The others only read, so they need none.
 */
@Service
class QuoteService(
    private val quotes: QuoteRepository,
) {
    /** Up to [size] quotes, newest first, starting after [position], or from the newest if it is null. */
    fun list(
        search: String,
        position: ListPosition?,
        size: Int,
    ): QuotePart {
        // One more than asked, only to know if there is a following part.
        val found = quotes.findAfter(position?.postedAt, position?.id, search.trim(), size + 1)
        val shown = found.take(size)
        return QuotePart(
            quotes = shown,
            next = if (found.size > size) shown.last().toListPosition() else null,
            total = quotes.count(),
        )
    }

    fun random(except: Long?): Quote = quotes.findRandom(except) ?: throw quoteNotFound()

    fun get(id: Long): Quote = quotes.findByIdOrNull(id) ?: throw quoteNotFound()

    @Transactional
    fun create(request: QuoteRequest): Quote =
        quotes.save(
            Quote(
                content = request.content,
                author = request.authorOrNull(),
                postedAt = request.postedAt ?: Instant.now(),
            ),
        )

    /** No call to `save`: Hibernate writes the changes of a quote read in the same transaction when it ends. */
    @Transactional
    fun update(
        id: Long,
        request: QuoteRequest,
    ): Quote {
        val quote = get(id)
        quote.content = request.content
        quote.author = request.authorOrNull()
        quote.postedAt = request.postedAt ?: quote.postedAt
        return quote
    }

    @Transactional
    fun delete(id: Long) {
        if (quotes.deleteQuote(id) == 0) throw quoteNotFound()
    }

    private fun quoteNotFound(): ApiException = ApiException(HttpStatus.NOT_FOUND, ErrorCode.QUOTE_NOT_FOUND)
}

/** One part of the list. [next] is where the following part starts, or null at the end. [total] counts all the quotes. */
data class QuotePart(
    val quotes: List<Quote>,
    val next: ListPosition?,
    val total: Long,
)
