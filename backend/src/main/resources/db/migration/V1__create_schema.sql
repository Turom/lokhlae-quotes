-- The whole schema, in one file until version 1.0. See AGENTS.md before you edit it.

-- What the search compares: only the letters and digits, without case or accents.
-- "C’est où, Cœur ?" becomes "c est ou coeur". Anything else, such as punctuation, counts as one space.
-- unaccent is an official PostgreSQL extension, installed by docker/postgres/init/01-roles.sh.
-- PostgreSQL only accepts an `immutable` function in a generated column. unaccent is not marked so, because its
-- rules can be edited. We never edit them.
create function searchable(value text) returns text
    language sql immutable
    return trim(regexp_replace(lower(unaccent('unaccent', value)), '[^[:alnum:]]+', ' ', 'g'));

create table quotes (
    id          bigint generated always as identity primary key,
    -- At least one visible character: spaces and line breaks alone are refused.
    content     text not null check (content ~ '\S'),
    -- Who said it, when it is known. Without an author it is null, never an empty text.
    author      text check (author ~ '\S'),
    -- When the quote was published: the date of the post on X, or the one chosen in the back office.
    posted_at   timestamptz not null,
    -- The text and the author, which the search reads. PostgreSQL keeps this copy up to date by itself.
    -- The line break between them stops a search from matching the end of one with the start of the other.
    search_text text not null
        generated always as (searchable(content) || E'\n' || searchable(coalesce(author, ''))) stored
);

-- The list is read in this order, starting from the end.
create index quotes_posted_at_id on quotes (posted_at, id);

-- The logins of the back office. Spring Session reads and writes these two tables by itself.
-- Copied from its file schema-postgresql.sql: https://github.com/spring-projects/spring-session
create table spring_session (
    primary_id            char(36) not null,
    session_id            char(36) not null,
    creation_time         bigint not null,
    last_access_time      bigint not null,
    max_inactive_interval int not null,
    expiry_time           bigint not null,
    principal_name        varchar(100),
    constraint spring_session_pk primary key (primary_id)
);

create unique index spring_session_ix1 on spring_session (session_id);
create index spring_session_ix2 on spring_session (expiry_time);
create index spring_session_ix3 on spring_session (principal_name);

create table spring_session_attributes (
    session_primary_id char(36) not null,
    attribute_name     varchar(200) not null,
    attribute_bytes    bytea not null,
    constraint spring_session_attributes_pk primary key (session_primary_id, attribute_name),
    constraint spring_session_attributes_fk foreign key (session_primary_id)
        references spring_session (primary_id) on delete cascade
);
