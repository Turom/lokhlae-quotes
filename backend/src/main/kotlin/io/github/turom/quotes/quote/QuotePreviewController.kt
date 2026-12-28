package io.github.turom.quotes.quote

import io.github.turom.quotes.error.ApiException
import io.github.turom.quotes.error.ErrorCode
import io.swagger.v3.oas.annotations.Hidden
import org.springframework.data.repository.findByIdOrNull
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.util.HtmlUtils

/**
 * The tags that Discord and others read to show a link to a quote. They don't run JavaScript, so Angular cannot add them.
 *
 * nginx inserts this answer in the page of the quote. The frontend never calls it, so it is not in the contract.
 */
@Hidden
@RestController
class QuotePreviewController(
    private val quotes: QuoteRepository,
) {
    @GetMapping("/api/v1/quotes/{id}/preview", produces = ["text/html;charset=UTF-8"])
    fun preview(
        @PathVariable id: Long,
    ): String {
        val quote = quotes.findByIdOrNull(id) ?: throw ApiException(HttpStatus.NOT_FOUND, ErrorCode.QUOTE_NOT_FOUND)
        val text = listOfNotNull(quote.content, quote.author?.let { "— $it" }).joinToString("\n")
        // Written line by line: a quote can have several lines, which must stay as they are.
        return """<meta property="og:title" content="Loky No Context">""" + "\n" +
            """<meta property="og:description" content="${HtmlUtils.htmlEscape(text, "UTF-8")}">"""
    }
}
