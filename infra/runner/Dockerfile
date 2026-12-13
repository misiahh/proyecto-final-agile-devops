# Runner self-hosted de GitHub Actions para el análisis de SonarQube.
# Corre dentro de la red de Docker Compose, así que llega a http://sonarqube:9000,
# algo que los runners de GitHub no pueden hacer.
ARG RUNNER_VERSION=2.339.0
FROM ghcr.io/actions/actions-runner:${RUNNER_VERSION}

# Misma versión del scanner que usa Jenkins (casc/jenkins.yaml)
ARG SONAR_SCANNER_VERSION=8.5.0.16571
ARG SONAR_SCANNER_SHA256=62a200079f5ed38682e59ce5fb507f75b7a3c8dd672cfaf647be15a2406422cd

USER root

# Scanner con su JRE incluido, verificado con su SHA-256
RUN curl -fsSL -o /tmp/scanner.zip \
      "https://binaries.sonarsource.com/Distribution/sonar-scanner-cli/sonar-scanner-cli-${SONAR_SCANNER_VERSION}-linux-x64.zip" \
 && echo "${SONAR_SCANNER_SHA256}  /tmp/scanner.zip" | sha256sum -c - \
 && unzip -q /tmp/scanner.zip -d /opt \
 && mv "/opt/sonar-scanner-${SONAR_SCANNER_VERSION}-linux-x64" /opt/sonar-scanner \
 && ln -s /opt/sonar-scanner/bin/sonar-scanner /usr/local/bin/sonar-scanner \
 && rm /tmp/scanner.zip

# La imagen oficial da al usuario runner sudo sin contraseña y el grupo docker.
# Este runner solo analiza código: se le quitan los dos.
RUN gpasswd -d runner sudo && gpasswd -d runner docker \
 && mkdir /runner-state && chown runner:runner /runner-state

COPY --chmod=755 entrypoint.sh /usr/local/bin/runner-entrypoint

USER runner
WORKDIR /home/runner
ENTRYPOINT ["runner-entrypoint"]
