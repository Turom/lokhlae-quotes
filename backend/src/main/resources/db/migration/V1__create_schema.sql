-- The whole schema, in one file until version 1.0. See AGENTS.md before you edit it.

-- What the search compares: "Mon Cœur" becomes "mon coeur".
-- unaccent is an official PostgreSQL extension, installed by docker/postgres/init/01-roles.sh.
-- PostgreSQL only accepts an `immutable` function in a generated column. unaccent is not marked so, because its
-- rules can be edited. We never edit them.
create function searchable(value text) returns text
    language sql immutable
    return lower(unaccent('unaccent', value));

create table quotes (
    id          bigint generated always as identity primary key,
    -- At least one visible character: spaces and line breaks alone are refused.
    content     text not null check (content ~ '\S'),
    -- When the quote was published: the date of the post on X, or the one chosen in the back office.
    posted_at   timestamptz not null,
    -- PostgreSQL keeps this copy up to date by itself. The search reads it instead of `content`.
    search_text text not null generated always as (searchable(content)) stored
);

-- The list is read in this order, starting from the end.
create index quotes_posted_at_id on quotes (posted_at, id);
