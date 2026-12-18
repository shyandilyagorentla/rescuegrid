# Stage 1: Build Spring Boot application
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN mvn -B -DskipTests clean package

# Stage 2: Lightweight Java runtime
FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system rescuegrid \
    && useradd --system --gid rescuegrid rescuegrid

COPY --from=build --chown=rescuegrid:rescuegrid \
    /app/target/rescuegrid-backend-0.0.1-SNAPSHOT.jar \
    /app/app.jar

USER rescuegrid

EXPOSE 8084

ENTRYPOINT ["java", "-Xms128m", "-Xmx512m", "-jar", "/app/app.jar"]
