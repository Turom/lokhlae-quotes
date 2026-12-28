package io.github.turom.quotes.quote

import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

/** One row of the `quotes` table. Not a data class: Hibernate needs two objects with the same ID to be equal. */
@Entity
@Table(name = "quotes")
class Quote(
    var content: String,
    /** Who said it. Null when it is not known. */
    var author: String? = null,
    /** A moment in UTC. The browser shows it in the visitor's time zone. */
    var postedAt: Instant = Instant.now(),
) {
    /** Chosen by PostgreSQL, so it is null until the quote is saved. */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null
        protected set

    override fun equals(other: Any?): Boolean = this === other || (other is Quote && id != null && id == other.id)

    override fun hashCode(): Int = Quote::class.hashCode()

    override fun toString(): String = "Quote(id=$id)"
}
