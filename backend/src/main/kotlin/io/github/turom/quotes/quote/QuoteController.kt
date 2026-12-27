package io.github.turom.quotes.quote

import io.github.turom.quotes.error.ApiException
import io.github.turom.quotes.error.ErrorCode
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.Size
import org.springframework.data.repository.findByIdOrNull
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

/** The public, read-only API. */
@RestController
@RequestMapping("/api/quotes")
class QuoteController(private val quotes: QuoteRepository) {

    /** Newest first, in parts, for the infinite scroll. */
    @GetMapping
    fun list(
        @RequestParam(defaultValue = "") @Size(max = 200) search: String,
        @RequestParam after: Long?,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) size: Int,
    ): QuoteList {
        // One more than asked, only to know if there is a following part.
        val found = quotes.findAfter(after, search.trim(), size + 1)
        val shown = found.take(size)
        return QuoteList(
            quotes = shown.map(Quote::toResponse),
            next = if (found.size > size) shown.last().id else null,
        )
    }

    /** `except` is the quote on screen, so that the button never shows the same one twice in a row. */
    @GetMapping("/random")
    fun random(@RequestParam except: Long?): QuoteResponse =
        quotes.findRandom(except)?.toResponse() ?: throw notFound()

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long): QuoteResponse =
        quotes.findByIdOrNull(id)?.toResponse() ?: throw notFound()

    private fun notFound(): ApiException = ApiException(HttpStatus.NOT_FOUND, ErrorCode.QUOTE_NOT_FOUND)
}
