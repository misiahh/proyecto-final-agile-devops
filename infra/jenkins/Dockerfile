# Imagen de Jenkins para la práctica:
#   - Jenkins LTS con JDK 21 (versión fijada)
#   - Cliente de Docker y buildx para construir imágenes con el Docker del host
#   - Plugins fijados en plugins.txt
#   - Sin asistente inicial: toda la configuración llega por JCasC (casc/jenkins.yaml)
FROM jenkins/jenkins:2.580.3-lts-jdk21

USER root

# Cliente de Docker desde el repositorio oficial (solo el CLI y buildx, sin el daemon:
# los builds usan el daemon del host a través del socket montado en docker-compose.yml)
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl \
 && install -m 0755 -d /etc/apt/keyrings \
 && curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc \
 && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
      > /etc/apt/sources.list.d/docker.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends docker-ce-cli docker-buildx-plugin \
 && rm -rf /var/lib/apt/lists/*

USER jenkins

ENV JAVA_OPTS="-Djenkins.install.runSetupWizard=false" \
    CASC_JENKINS_CONFIG=/usr/share/jenkins/casc

COPY --chown=jenkins:jenkins plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
