package io.github.turom.quotes.quote

import io.github.turom.quotes.error.ApiException
import io.github.turom.quotes.error.ApiProblem
import io.github.turom.quotes.error.ErrorCode
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.media.Content
import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.Size
import org.springframework.data.repository.findByIdOrNull
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

/**
 * The public, read-only API.
 *
 * The frontend calls it through generated code: the tag names the service, and each operationId names a method.
 * After a change here, run `./gradlew generateApi`.
 */
@RestController
@RequestMapping("/api/v1/quotes")
@Tag(name = "Quotes")
@ApiResponse(responseCode = "200", description = "Success", useReturnTypeSchema = true)
@ApiResponse(
    responseCode = "default",
    description = "Error",
    content = [
        Content(
            mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
            schema = Schema(implementation = ApiProblem::class),
        ),
    ],
)
class QuoteController(
    private val quotes: QuoteRepository,
) {
    /** Newest first, in parts, for the infinite scroll. */
    @Operation(operationId = "listQuotes")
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
    @Operation(operationId = "getRandomQuote")
    @GetMapping("/random")
    fun random(
        @RequestParam except: Long?,
    ): QuoteResponse = quotes.findRandom(except)?.toResponse() ?: throw notFound()

    @Operation(operationId = "getQuote")
    @GetMapping("/{id}")
    fun get(
        @PathVariable id: Long,
    ): QuoteResponse = quotes.findByIdOrNull(id)?.toResponse() ?: throw notFound()

    private fun notFound(): ApiException = ApiException(HttpStatus.NOT_FOUND, ErrorCode.QUOTE_NOT_FOUND)
}
