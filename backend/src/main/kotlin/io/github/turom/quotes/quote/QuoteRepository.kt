package io.github.turom.quotes.quote

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import java.time.Instant

interface QuoteRepository : JpaRepository<Quote, Long> {
    /**
     * A random quote. The one with the ID [except] comes last, so it is only returned when it is alone. Null avoids none.
     *
     * Reads the whole table. Fine for thousands of quotes (2 ms for 10,000), not for millions.
     */
    @Query("select * from quotes order by (id = cast(:except as bigint)), random() limit 1", nativeQuery = true)
    fun findRandom(except: Long?): Quote?

    /**
     * Up to [limit] quotes, newest first, starting after this date and this ID, or from the newest if they are null.
     * The ID separates the quotes posted at the same moment. See [ListPosition].
     * Only those whose text or author contains [search], compared without case, accents or punctuation.
     * An empty text matches everything. A text without any letter or digit, such as "?", matches nothing.
     *
     * The index on (posted_at, id) avoids a sort. The search has no index: a rare word reads every quote.
     */
    @Query(
        """
        select * from quotes
        where (:search = '' or (searchable(:search) <> '' and strpos(search_text, searchable(:search)) > 0))
          and (cast(:afterDate as timestamptz) is null
               or (posted_at, id) < (cast(:afterDate as timestamptz), cast(:afterId as bigint)))
        order by posted_at desc, id desc
        limit :limit
        """,
        nativeQuery = true,
    )
    fun findAfter(
        afterDate: Instant?,
        afterId: Long?,
        search: String,
        limit: Int,
    ): List<Quote>

    /**
     * Returns how many quotes were deleted: 1, or 0 if there is none with this ID.
     * One single query, so two users who delete the same quote at once cannot disturb each other.
     * Hibernate does not see what such a query does, so `clearAutomatically` makes it forget the quotes it has in memory.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Quote where id = :id")
    fun deleteQuote(id: Long): Int
}
