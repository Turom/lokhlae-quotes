package io.github.turom.quotes.quote

import io.github.turom.quotes.TestcontainersConfiguration
import org.hamcrest.Matchers.containsString
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.test.web.servlet.get
import org.springframework.transaction.annotation.Transactional

@Import(TestcontainersConfiguration::class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class QuotePreviewTests(
    @Autowired private val mvc: MockMvc,
    @Autowired private val quotes: QuoteRepository,
) {
    @Test
    fun `the preview shows the quote and its author`() {
        preview(Quote("Être à l'heure", author = "Zoé")).andExpect {
            status { isOk() }
            content { string(containsString("""og:description" content="Être à l&#39;heure${"\n"}— Zoé">""")) }
        }
    }

    @Test
    fun `the preview of a quote without author shows only the quote`() {
        preview(Quote("Bonjour")).andExpect {
            content { string(containsString("""og:description" content="Bonjour">""")) }
        }
    }

    @Test
    fun `a quote cannot add its own HTML to the page`() {
        preview(Quote("""a"><script>alert(1)</script>""")).andExpect {
            content {
                string(containsString("""content="a&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;">"""))
            }
        }
    }

    @Test
    fun `there is no preview of an unknown quote`() {
        mvc.get("/api/v1/quotes/999999/preview").andExpect { status { isNotFound() } }
    }

    private fun preview(quote: Quote): ResultActionsDsl = mvc.get("/api/v1/quotes/${quotes.save(quote).id}/preview")
}
