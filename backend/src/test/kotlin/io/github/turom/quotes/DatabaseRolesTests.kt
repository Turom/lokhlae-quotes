package io.github.turom.quotes

import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.context.annotation.Import
import org.springframework.dao.DataAccessException
import org.springframework.jdbc.core.JdbcTemplate
import kotlin.test.assertContains
import kotlin.test.assertEquals

@Import(TestcontainersConfiguration::class)
@SpringBootTest
class DatabaseRolesTests(
    @Autowired private val jdbc: JdbcTemplate,
) {
    @Test
    fun `the application connects with the restricted role`() {
        assertEquals("quotes_app", jdbc.queryForObject("select current_user", String::class.java))
    }

    @Test
    fun `the application role cannot change the schema`() {
        val error = assertThrows<DataAccessException> { jdbc.execute("create table forbidden (id int)") }

        assertContains(error.message.orEmpty() + error.cause?.message, "permission denied")
    }

    @Test
    fun `a query of the application is limited to 5 seconds`() {
        assertEquals("5s", jdbc.queryForObject("show statement_timeout", String::class.java))
    }
}
