package io.github.turom.quotes.error

import io.swagger.v3.oas.annotations.media.Schema
import org.springframework.http.HttpStatus
import org.springframework.http.HttpStatusCode
import org.springframework.http.ProblemDetail
import org.springframework.web.ErrorResponseException

/** What the frontend reads to choose its translated message. Renaming a code breaks that message. */
@Schema(enumAsRef = true)
enum class ErrorCode {
    QUOTE_NOT_FOUND,

    // General codes, for the errors that have none of their own.
    INVALID_REQUEST,
    UNAUTHENTICATED,
    FORBIDDEN,
    NOT_FOUND,
    INTERNAL_ERROR,
    ;

    companion object {
        fun of(status: HttpStatusCode): ErrorCode =
            when {
                status.value() == 401 -> UNAUTHENTICATED
                status.value() == 403 -> FORBIDDEN
                status.value() == 404 -> NOT_FOUND
                status.is4xxClientError -> INVALID_REQUEST
                else -> INTERNAL_ERROR
            }
    }
}

/** Throw it anywhere to answer with this status and code. */
class ApiException(
    status: HttpStatus,
    code: ErrorCode,
) : ErrorResponseException(status, problem(status, code), null)

fun problem(
    status: HttpStatusCode,
    code: ErrorCode = ErrorCode.of(status),
): ProblemDetail = ProblemDetail.forStatus(status).withCode(code)

fun ProblemDetail.withCode(code: ErrorCode): ProblemDetail = apply { setProperty("code", code) }

/** Nothing is added when the list is empty: the frontend then shows a general message. */
fun ProblemDetail.withInvalidFields(fields: List<String>): ProblemDetail =
    apply { if (fields.isNotEmpty()) setProperty("invalidFields", fields.distinct().sorted()) }
