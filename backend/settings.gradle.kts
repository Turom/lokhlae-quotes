plugins {
    // Lets Gradle download the right JDK by itself when it is not installed.
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}

rootProject.name = "quotes-backend"
