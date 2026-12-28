package io.github.turom.quotes

import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get
import java.nio.file.Path
import kotlin.io.path.createParentDirectories
import kotlin.io.path.readText
import kotlin.io.path.writeText
import kotlin.test.assertEquals

/**
 * `api/openapi.json` is the contract with the frontend. It must always say what the code does.
 * `./gradlew generateApi` runs this class too, to write the file instead of checking it.
 */
@Import(TestcontainersConfiguration::class)
@SpringBootTest(
    properties = [
        // Only the API. Not Spring's internal error page, for example.
        "springdoc.paths-to-match=/api/**",
        "springdoc.default-produces-media-type=application/json",
        // The same code must always give the same file, easy to read in a diff.
        "springdoc.writer-with-default-pretty-printer=true",
        "springdoc.writer-with-order-by-keys=true",
    ],
)
@AutoConfigureMockMvc
class ContractTests(
    @Autowired private val mvc: MockMvc,
) {
    @Test
    fun `the contract is up to date`() {
        val actual = readContractFromCode()

        if (System.getProperty("contract.update") == "true") {
            CONTRACT.createParentDirectories().writeText(actual)
        }
        assertEquals(CONTRACT.readText(), actual, "The API changed. Run ./gradlew generateApi and commit the result.")
    }

    private fun readContractFromCode(): String {
        // Like every endpoint without a rule, this one needs a login.
        val response =
            mvc
                .get("/v3/api-docs") { with(user("test")) }
                .andExpect { status { isOk() } }
                .andReturn()
                .response
        return response.contentAsByteArray.decodeToString().trimEnd() + "\n"
    }

    private companion object {
        val CONTRACT: Path = Path.of("../api/openapi.json")
    }
}
