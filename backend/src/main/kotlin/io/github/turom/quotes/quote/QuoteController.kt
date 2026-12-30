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
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

const val QUOTES_PATH = "/api/v1/quotes"

/**
 * The public, read-only API. [QuoteAdminController] changes the quotes.
 *
 * The frontend calls it through generated code: the tag names the service, and each operationId names a method.
 * After a change here, run `./gradlew generateApi`.
 */
@RestController
@RequestMapping(QUOTES_PATH)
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
    private val quoteService: QuoteService,
) {
    /** Newest first, in parts, for the infinite scroll. `after` is the `next` of the previous part. */
    @Operation(operationId = "listQuotes")
    @GetMapping
    fun list(
        @RequestParam(defaultValue = "") @Size(max = 200) search: String,
        @RequestParam(defaultValue = "") after: String,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) size: Int,
    ): QuoteList {
        val position = if (after.isEmpty()) null else ListPosition.parse(after) ?: throw invalidPosition()
        val part = quoteService.list(search, position, size)
        return QuoteList(
            quotes = part.quotes.map(Quote::toResponse),
            next = part.next?.toString(),
            total = part.total,
        )
    }

    /** `except` is the quote on screen, so that the button never shows the same one twice in a row. */
    @Operation(operationId = "getRandomQuote")
    @GetMapping("/random")
    fun random(
        @RequestParam except: Long?,
    ): QuoteResponse = quoteService.random(except).toResponse()

    @Operation(operationId = "getQuote")
    @GetMapping("/{id}")
    fun get(
        @PathVariable id: Long,
    ): QuoteResponse = quoteService.get(id).toResponse()

    private fun invalidPosition(): ApiException = ApiException(HttpStatus.BAD_REQUEST, ErrorCode.INVALID_REQUEST)
}
