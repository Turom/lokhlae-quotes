# Stage 1: compile. It needs a full JDK and Gradle, which never reach the final image.
FROM eclipse-temurin:25-jdk-noble AS build
WORKDIR /workspace

# Dependencies change less often than code. Copying the build files first lets Docker
# reuse this slow step until one of them changes.
COPY gradlew *.gradle.kts ./
COPY gradle gradle
RUN ./gradlew --no-daemon dependencies > /dev/null

COPY src/main src/main
RUN ./gradlew --no-daemon bootJar

# Split the jar in layers: libraries on one side, our code on the other.
RUN java -Djarmode=tools -jar build/libs/*-SNAPSHOT.jar extract --layers --launcher --destination extracted

# Stage 2: run. Only a Java runtime and the application.
FROM eclipse-temurin:25-jre-noble
WORKDIR /app

RUN useradd --system --uid 10001 --no-create-home app

COPY --from=build /workspace/extracted/dependencies/ ./
COPY --from=build /workspace/extracted/spring-boot-loader/ ./
COPY --from=build /workspace/extracted/snapshot-dependencies/ ./
COPY --from=build /workspace/extracted/application/ ./

# A number, so that the host can check it is not root.
USER 10001

# Sized for a small server: the heap takes at most 60% of the container's memory limit.
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:MaxRAMPercentage=60 -XX:+UseCompactObjectHeaders"

EXPOSE 8080
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
