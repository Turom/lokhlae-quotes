package io.github.turom.quotes.quote

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface QuoteRepository : JpaRepository<Quote, Long> {
    /**
     * A random quote. The one with the ID [except] comes last, so it is only returned when it is alone. Null avoids none.
     *
     * Reads the whole table. Fine for thousands of quotes (2 ms for 10,000), not for millions.
     */
    @Query("select * from quotes order by (id = cast(:except as bigint)), random() limit 1", nativeQuery = true)
    fun findRandom(except: Long?): Quote?

    /**
     * Up to [limit] quotes, newest first, starting after the quote with the ID [after], or from the newest if it is null.
     * The ID also separates quotes posted at the same moment.
     * Only those whose text or author contains [search], compared without case, accents or punctuation.
     * An empty text matches everything. A text without any letter or digit, such as "?", matches nothing.
     *
     * The index on (posted_at, id) avoids a sort. The search has no index: a rare word reads every quote.
     */
    @Query(
        """
        select * from quotes
        where (:search = '' or (searchable(:search) <> '' and strpos(search_text, searchable(:search)) > 0))
          and (cast(:after as bigint) is null
               or (posted_at, id) < (select posted_at, id from quotes where id = :after))
        order by posted_at desc, id desc
        limit :limit
        """,
        nativeQuery = true,
    )
    fun findAfter(
        after: Long?,
        search: String,
        limit: Int,
    ): List<Quote>
}
