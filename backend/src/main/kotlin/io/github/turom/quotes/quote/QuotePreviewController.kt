package io.github.turom.quotes.quote

import io.swagger.v3.oas.annotations.Hidden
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
    private val quoteService: QuoteService,
) {
    @GetMapping("/api/v1/quotes/{id}/preview", produces = ["text/html;charset=UTF-8"])
    fun preview(
        @PathVariable id: Long,
    ): String {
        val quote = quoteService.get(id)
        val text = listOfNotNull(quote.content, quote.author?.let { "— $it" }).joinToString("\n")
        // Written line by line: a quote can have several lines, which must stay as they are.
        return """<meta property="og:title" content="Loky No Context">""" + "\n" +
            """<meta property="og:description" content="${HtmlUtils.htmlEscape(text, "UTF-8")}">"""
    }
}
