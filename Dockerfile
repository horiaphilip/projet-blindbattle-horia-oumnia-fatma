FROM node:22-alpine AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend .
RUN npx ng build

FROM eclipse-temurin:25-jdk AS backend
WORKDIR /app
COPY backend/.mvn .mvn
COPY backend/mvnw backend/pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY backend/src src
RUN ./mvnw -q -B package -DskipTests

FROM caddy:2-alpine AS caddy

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
COPY frontend/Caddyfile /etc/caddy/Caddyfile
COPY --from=frontend /app/dist/projet-blindbattle-horia-oumnia-fatma/browser /srv
COPY --from=backend /app/target/*.jar app.jar
ENV BACKEND=localhost:8080 \
    DOMAIN=:10000 \
    SPRING_PROFILES_ACTIVE=prod \
    JAVA_TOOL_OPTIONS="-Xmx300m -Xss512k -XX:MaxMetaspaceSize=150m -XX:+UseSerialGC"
EXPOSE 10000
CMD ["sh", "-c", "java -jar app.jar & exec caddy run --config /etc/caddy/Caddyfile"]
