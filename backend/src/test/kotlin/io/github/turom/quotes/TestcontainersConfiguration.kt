package io.github.turom.quotes

import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.test.context.DynamicPropertyRegistrar
import org.testcontainers.images.builder.Transferable
import org.testcontainers.postgresql.PostgreSQLContainer
import org.testcontainers.utility.MountableFile

/** The addresses that may log in during the tests, like the ones of `secrets/user_emails`. */
const val ALLOWED_EMAIL = "user@example.com"
const val ALLOWED_EMAIL_WITH_CAPITALS = "Second.User@example.com"

/**
 * Starts a throwaway PostgreSQL for the tests, with the same version and the same
 * two roles as Docker Compose, so a missing permission fails here and not in production.
 */
@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {
    @Bean
    fun postgresContainer(): PostgreSQLContainer =
        PostgreSQLContainer("postgres:18.7-alpine")
            .withDatabaseName("quotes")
            .withCopyToContainer(Transferable.of(OWNER_PASSWORD), "/run/secrets/db_owner_password")
            .withCopyToContainer(Transferable.of(APP_PASSWORD), "/run/secrets/db_app_password")
            .withCopyFileToContainer(
                MountableFile.forHostPath("../docker/postgres/init/01-roles.sh"),
                "/docker-entrypoint-initdb.d/01-roles.sh",
            )

    @Bean
    fun databaseProperties(postgres: PostgreSQLContainer): DynamicPropertyRegistrar =
        DynamicPropertyRegistrar { registry ->
            registry.add("spring.datasource.url", postgres::getJdbcUrl)
            registry.add("db_owner_password") { OWNER_PASSWORD }
            registry.add("db_app_password") { APP_PASSWORD }
            // The application does not start without them. LoginTests replaces Google by a local server.
            registry.add("google_client_id") { "client-test-only" }
            registry.add("google_client_secret") { "secret-test-only" }
            registry.add("user_emails") { "$ALLOWED_EMAIL,$ALLOWED_EMAIL_WITH_CAPITALS" }
        }

    private companion object {
        const val OWNER_PASSWORD = "owner-test-only"
        const val APP_PASSWORD = "app-test-only"
    }
}
