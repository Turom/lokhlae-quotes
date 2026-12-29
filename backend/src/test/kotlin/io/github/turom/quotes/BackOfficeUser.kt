package io.github.turom.quotes

import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.OidcLoginRequestPostProcessor
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin

/** For MockMvc: `with(backOfficeUser())` sends the request as somebody who is logged in, by default a user of the test list. */
fun backOfficeUser(email: String = ALLOWED_EMAIL): OidcLoginRequestPostProcessor =
    oidcLogin().idToken { it.claim("email", email).claim("email_verified", true).claim("name", "Test Person") }
