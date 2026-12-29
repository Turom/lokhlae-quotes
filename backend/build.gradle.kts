import org.openapitools.generator.gradle.plugin.tasks.GenerateTask

plugins {
    kotlin("jvm") version "2.5.0"
    // Kotlin classes are final by default. Spring and JPA need to extend some of them,
    // so these two plugins open the annotated classes and add the constructors JPA expects.
    kotlin("plugin.spring") version "2.5.0"
    kotlin("plugin.jpa") version "2.5.0"
    id("org.springframework.boot") version "4.2.1"
    id("io.spring.dependency-management") version "1.1.7"
    // Writes the Angular services and models from the API contract.
    id("org.openapi.generator") version "7.28.0"
    // Formats the Kotlin files, like Prettier does for the frontend.
    id("com.diffplug.spotless") version "8.12.0"
}

group = "io.github.turom"
version = "0.0.1-SNAPSHOT"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

// Almost no versions here: Spring Boot chooses versions that are tested together.
dependencies {
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.springframework.boot:spring-boot-starter-security")
    // The login with Google.
    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-client")
    // Keeps the sessions in PostgreSQL, so that a restart does not log the users out.
    implementation("org.springframework.boot:spring-boot-starter-session-jdbc")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.flywaydb:flyway-database-postgresql")
    // Only the annotations that describe the API, such as @Operation. They do nothing at runtime.
    implementation("io.swagger.core.v3:swagger-annotations:3.0.0")
    implementation("org.jetbrains.kotlin:kotlin-reflect")
    implementation("tools.jackson.module:jackson-module-kotlin")
    runtimeOnly("org.postgresql:postgresql")

    testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
    testImplementation("org.springframework.boot:spring-boot-starter-security-test")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
    testImplementation("org.jetbrains.kotlin:kotlin-test-junit5")
    // Reads the controllers and describes them in the OpenAPI format. In the tests only,
    // so the application in production has no documentation endpoint to protect.
    testImplementation("org.springdoc:springdoc-openapi-starter-webmvc-api:3.3.1")
    // Plays the role of Google in the tests.
    testImplementation("no.nav.security:mock-oauth2-server:8.1.0")
    testImplementation("org.testcontainers:testcontainers-junit-jupiter")
    testImplementation("org.testcontainers:testcontainers-postgresql")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

kotlin {
    compilerOptions {
        // Treat Spring's null-safety annotations as real Kotlin types.
        freeCompilerArgs.addAll("-Xjsr305=strict", "-Xemit-jvm-type-annotations")
    }
}

// `spotlessApply` fixes the format. `spotlessCheck` only checks it, and `build` runs it too.
// The rules are the default ones of ktlint: the Kotlin conventions, with one parameter per line.
spotless {
    kotlin {
        ktlint("1.8.0")
    }
    kotlinGradle {
        ktlint("1.8.0")
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
    // The tests start PostgreSQL with the same role script as Docker Compose.
    inputs.dir("../docker/postgres/init")
}

tasks.bootRun {
    // `./gradlew bootRun` is only for local development.
    systemProperty("spring.profiles.active", "local")
    environment("SECRETS_DIR", file("../secrets").absolutePath)
}

// The API contract: Kotlin code -> api/openapi.json -> Angular services and models.
val contractFile = file("../api/openapi.json")

tasks.test {
    // The contract test compares this file with the code, so a change of the file runs it again.
    inputs.files(contractFile)
}

val updateContract =
    tasks.register<Test>("updateContract") {
        group = "api"
        description = "Writes api/openapi.json from the controllers."
        testClassesDirs =
            sourceSets.test
                .get()
                .output.classesDirs
        classpath = sourceSets.test.get().runtimeClasspath
        filter { includeTestsMatching("*ContractTests") }
        systemProperty("contract.update", "true")
        // The file is written by the test, so Gradle cannot know whether it is up to date.
        outputs.upToDateWhen { false }
    }

val generateAngularClient =
    tasks.register<GenerateTask>("generateAngularClient") {
        group = "api"
        description = "Writes the Angular services and models from api/openapi.json."
        mustRunAfter(updateContract)
        generatorName = "typescript-angular"
        inputSpec = contractFile
        outputDir = file("../frontend/src/app/api")
        // Files for a client published as its own npm package.
        openapiGeneratorIgnoreList = listOf(".gitignore", "README.md", "git_push.sh")
        // Removes the file of a model that no longer exists.
        cleanupOutput = true
        configOptions =
            mapOf(
                "ngVersion" to "22.0.0",
                "fileNaming" to "kebab-case",
                // getRandomQuote({ except: 6 }) and not getRandomQuote(6).
                "useSingleRequestParameter" to "true",
            )
    }

tasks.register("generateApi") {
    group = "api"
    description = "Updates the API contract, then the Angular services. Run it after every change to the API."
    dependsOn(updateContract, generateAngularClient)
}
