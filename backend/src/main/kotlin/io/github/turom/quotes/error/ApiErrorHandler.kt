package io.github.turom.quotes.error

import jakarta.servlet.RequestDispatcher.ERROR_STATUS_CODE
import jakarta.servlet.http.HttpServletRequest
import org.springframework.boot.webmvc.error.ErrorController
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatusCode
import org.springframework.http.ProblemDetail
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.context.request.WebRequest
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler

/** Errors found by Spring MVC, such as an invalid parameter. The parent class writes the answer, this one adds the code. */
@RestControllerAdvice
class ApiErrorHandler : ResponseEntityExceptionHandler() {

    override fun createResponseEntity(
        body: Any?,
        headers: HttpHeaders,
        statusCode: HttpStatusCode,
        request: WebRequest,
    ): ResponseEntity<Any> {
        if (body is ProblemDetail && body.properties?.containsKey("code") != true) {
            body.withCode(ErrorCode.of(statusCode))
        }
        return super.createResponseEntity(body, headers, statusCode, request)
    }
}

/**
 * All the other errors: a request refused by Spring Security, or a bug.
 * Tomcat sends them here. Only the status is published, and the details of a bug stay in the logs.
 */
@RestController
class ApiErrorController : ErrorController {

    @RequestMapping("/error")
    fun error(request: HttpServletRequest): ResponseEntity<ProblemDetail> {
        val status = HttpStatusCode.valueOf(request.getAttribute(ERROR_STATUS_CODE) as? Int ?: 404)
        return ResponseEntity.of(problem(status)).build()
    }
}
