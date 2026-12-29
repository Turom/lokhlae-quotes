package io.github.turom.quotes.error

import java.net.URI

/**
 * What an error looks like in the API contract. Only describes it: Spring sends its own [org.springframework.http.ProblemDetail],
 * which cannot declare the `code` that we add. `ErrorTests` checks that the real answers match.
 */
data class ApiProblem(
    val type: URI?,
    val title: String?,
    val status: Int,
    val detail: String?,
    val instance: URI?,
    val code: ErrorCode,
    /** With INVALID_REQUEST only: the fields of the JSON body to correct, such as `content`. Missing when none is known. */
    val invalidFields: List<String>?,
)
