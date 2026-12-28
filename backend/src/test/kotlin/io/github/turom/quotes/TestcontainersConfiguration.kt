package io.github.turom.quotes

import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.test.context.DynamicPropertyRegistrar
import org.testcontainers.images.builder.Transferable
import org.testcontainers.postgresql.PostgreSQLContainer
import org.testcontainers.utility.MountableFile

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
        }

    private companion object {
        const val OWNER_PASSWORD = "owner-test-only"
        const val APP_PASSWORD = "app-test-only"
    }
}
