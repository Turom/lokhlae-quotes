package io.github.turom.quotes.quote

import java.time.Instant
import java.time.format.DateTimeParseException

/**
 * A place in the list: just after the quote with this date and this ID.
 *
 * It contains the date, and not only the ID, so that the list can continue even after this quote was deleted or edited.
 * The browser receives it as a text, `2024-01-01T00:00:00Z_42`, and sends it back without reading it.
 */
data class ListPosition(
    val postedAt: Instant,
    val id: Long,
) {
    override fun toString(): String = "${postedAt}_$id"

    companion object {
        /** Null when the text is not a position. */
        fun parse(text: String): ListPosition? {
            val id = text.substringAfter('_', missingDelimiterValue = "").toLongOrNull() ?: return null
            return try {
                ListPosition(postedAt = Instant.parse(text.substringBefore('_')), id = id)
            } catch (_: DateTimeParseException) {
                null
            }
        }
    }
}
