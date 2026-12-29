package io.github.turom.quotes.auth

import io.github.turom.quotes.error.ApiProblem
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.media.Content
import io.swagger.v3.oas.annotations.media.Schema
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.servlet.http.HttpServletRequest
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

/** What the back office shows about the person who is logged in. */
data class UserResponse(
    val name: String,
)

/**
 * The login itself is not here: Spring Security answers on the paths declared in `SecurityConfig`.
 * The browser must open them as pages, because they lead to Google.
 */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth")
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
class AuthController {
    /** Answers 401 when nobody is logged in. */
    @Operation(operationId = "getUser")
    @ApiResponse(responseCode = "200", description = "Success", useReturnTypeSchema = true)
    @GetMapping("/me")
    fun me(
        @Parameter(hidden = true) @AuthenticationPrincipal user: OidcUser,
    ): UserResponse = UserResponse(name = user.fullName ?: user.email.orEmpty())

    /** Ends our session. The person stays logged in to Google. */
    @Operation(operationId = "logout")
    @ApiResponse(responseCode = "204", description = "Success")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun logout(request: HttpServletRequest) {
        // Spring Security is behind this standard method: it also deletes the session and the CSRF token.
        request.logout()
    }
}
