package io.github.turom.quotes.config

import org.springframework.boot.jackson.JacksonComponent
import tools.jackson.core.JsonParser
import tools.jackson.databind.DeserializationContext
import tools.jackson.databind.deser.jdk.StringDeserializer

/**
 * Reads every text of every JSON body, and removes the spaces and line breaks around it.
 * PostgreSQL fails on the null character, so a text that contains one is refused, as in the parameters (`httpFirewall`).
 */
@JacksonComponent
class TextDeserializer : StringDeserializer() {
    override fun deserialize(
        parser: JsonParser,
        context: DeserializationContext,
    ): String? {
        val text: String = super.deserialize(parser, context) ?: return null
        if ('\u0000' in text) {
            throw context.weirdStringException(text, String::class.java, "contains a null character")
        }
        // Kotlin's isWhitespace also knows the non-breaking spaces of French, which @NotBlank does not.
        return text.trim { it.isWhitespace() || it.isISOControl() }
    }
}
