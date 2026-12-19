# Stage 1: Build Spring Boot Fat JAR (Java 21 LTS)
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /workspace
RUN apk add --no-cache maven
COPY pom.xml ./
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Minimal Hardened Non-Root Runtime (Java 21 JRE)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN apk add --no-cache ca-certificates wget && addgroup -S meghastra && adduser -S meghastra -G meghastra && mkdir -p /app/data && chown -R meghastra:meghastra /app
USER meghastra

COPY --from=builder /workspace/target/meghastra-backend-2.0.0.jar /app/app.jar

EXPOSE 8080
HEALTHCHECK --interval=20s --timeout=4s --start-period=25s --retries=3 \
  CMD wget -qO- http://localhost:8080/health/ready || exit 1

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
