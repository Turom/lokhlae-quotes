package io.github.turom.quotes.quote

import io.github.turom.quotes.error.ApiProblem
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.media.Content
import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.net.URI

/**
 * Changes the quotes. Only for the users: `SecurityConfig` opens nothing but GET on these paths.
 *
 * Its own tag gives it its own Angular service, so the public pages do not download it.
 * To read a quote before editing it, the back office uses the public [QuoteController].
 */
@RestController
@RequestMapping(QUOTES_PATH)
@Tag(name = "QuotesAdmin")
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
class QuoteAdminController(
    private val quoteService: QuoteService,
) {
    @Operation(operationId = "createQuote")
    @ApiResponse(responseCode = "201", description = "Created", useReturnTypeSchema = true)
    @PostMapping
    fun create(
        @Valid @RequestBody request: QuoteRequest,
    ): ResponseEntity<QuoteResponse> {
        val quote = quoteService.create(request).toResponse()
        return ResponseEntity.created(URI("$QUOTES_PATH/${quote.id}")).body(quote)
    }

    /** Replaces the text and the author. The ID never changes, because people share links to the quotes. */
    @Operation(operationId = "updateQuote")
    @ApiResponse(responseCode = "200", description = "Success", useReturnTypeSchema = true)
    @PutMapping("/{id}")
    fun update(
        @PathVariable id: Long,
        @Valid @RequestBody request: QuoteRequest,
    ): QuoteResponse = quoteService.update(id, request).toResponse()

    /** For good. Answers 404 when the quote does not exist, or not any more. */
    @Operation(operationId = "deleteQuote")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @PathVariable id: Long,
    ) {
        quoteService.delete(id)
    }
}
