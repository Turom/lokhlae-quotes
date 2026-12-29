package io.github.turom.quotes.auth

import io.github.turom.quotes.TestcontainersConfiguration
import io.github.turom.quotes.backOfficeUser
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get

/** Sessions last for weeks, so the list of users is also checked after the login. */
@Import(TestcontainersConfiguration::class)
@SpringBootTest
@AutoConfigureMockMvc
class UserAccessTests(
    @Autowired private val mvc: MockMvc,
) {
    @Test
    fun `a user has access`() {
        mvc.get("/api/v1/auth/me") { with(backOfficeUser()) }.andExpect { status { isOk() } }
    }

    @Test
    fun `an open session gives no access once the address left the list`() {
        mvc.get("/api/v1/auth/me") { with(backOfficeUser("former.user@example.com")) }.andExpect { status { isForbidden() } }
    }
}
