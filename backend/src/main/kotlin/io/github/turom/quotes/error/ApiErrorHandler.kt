package io.github.turom.quotes.error

import jakarta.servlet.RequestDispatcher.ERROR_STATUS_CODE
import jakarta.servlet.http.HttpServletRequest
import org.springframework.boot.webmvc.error.ErrorController
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.HttpStatusCode
import org.springframework.http.ProblemDetail
import org.springframework.http.ResponseEntity
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.context.request.WebRequest
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler
import tools.jackson.core.JacksonException
import java.sql.SQLException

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

    /** A field of the JSON body breaks a rule, such as `@Size`. */
    override fun handleMethodArgumentNotValid(
        ex: MethodArgumentNotValidException,
        headers: HttpHeaders,
        status: HttpStatusCode,
        request: WebRequest,
    ): ResponseEntity<Any>? {
        ex.body.withInvalidFields(ex.bindingResult.fieldErrors.map { it.field })
        return super.handleMethodArgumentNotValid(ex, headers, status, request)
    }

    /** The JSON body cannot be read: it is not JSON, a field is missing, or a date is not a date. */
    override fun handleHttpMessageNotReadable(
        ex: HttpMessageNotReadableException,
        headers: HttpHeaders,
        status: HttpStatusCode,
        request: WebRequest,
    ): ResponseEntity<Any>? {
        // Jackson says where it stopped. It stops at the first problem, so there is one field at most.
        val field =
            (ex.cause as? JacksonException)
                ?.path
                .orEmpty()
                .mapNotNull { it.propertyName }
                .joinToString(".")
        val problem = problem(status).withInvalidFields(listOf(field).filter { it.isNotEmpty() })
        return handleExceptionInternal(ex, problem, headers, status, request)
    }

    /**
     * The last protection: PostgreSQL refused a value that our own checks let through, such as a date in the year -100000.
     * Only the SQL code goes to the logs, because the message contains what the client sent.
     */
    @ExceptionHandler(DataIntegrityViolationException::class)
    fun handleRefusedByDatabase(
        ex: DataIntegrityViolationException,
        request: WebRequest,
    ): ResponseEntity<Any>? {
        logger.warn("PostgreSQL refused a value: SQL state ${(ex.mostSpecificCause as? SQLException)?.sqlState}")
        val status = HttpStatus.BAD_REQUEST
        return handleExceptionInternal(ex, problem(status), HttpHeaders(), status, request)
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
