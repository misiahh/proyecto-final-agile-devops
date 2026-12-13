// Pipeline CI/CD de la API de notas.
// Lo ejecuta el job multibranch "api-notas" de Jenkins (infra/jenkins/casc/jenkins.yaml)
// en cada rama del repositorio. Solo la rama main publica la imagen en DockerHub.
pipeline {
  agent any

  options {
    skipDefaultCheckout()          // el clonado es una etapa explícita
    timestamps()
    ansiColor('xterm')
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '15'))
    timeout(time: 30, unit: 'MINUTES')
  }

  tools {
    nodejs 'node-24'               // instalada por JCasC
  }

  environment {
    IMAGE_NAME    = 'misiahh/api-notas'
    TRIVY_IMAGE   = 'aquasec/trivy:0.77.0'
    TRIVY_CACHE   = 'trivy-cache'  // volumen del host con la base de datos de vulnerabilidades
    NPM_CONFIG_CACHE = "${WORKSPACE}/.npm"
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        script {
          // Con skipDefaultCheckout, 'checkout scm' no exporta GIT_COMMIT: se calcula aquí
          env.GIT_COMMIT  = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
          env.GIT_SHORT   = env.GIT_COMMIT.take(7)
          env.APP_VERSION = sh(script: "node -p \"require('./package.json').version\"", returnStdout: true).trim()
          env.IMAGE_TAG   = "${env.APP_VERSION}-${env.GIT_SHORT}"
          currentBuild.description = "${env.BRANCH_NAME} · ${env.IMAGE_TAG}"
        }
        sh 'node --version && npm --version && docker --version'
      }
    }

    stage('Instalar dependencias') {
      steps {
        sh 'npm ci --no-audit --no-fund'
      }
    }

    stage('Tests') {
      steps {
        sh 'npm test'
      }
      post {
        always {
          junit testResults: 'reports/junit.xml', allowEmptyResults: false
          recordCoverage(
            tools: [[parser: 'COBERTURA', pattern: 'coverage/cobertura-coverage.xml']],
            id: 'cobertura', name: 'Cobertura de tests',
            sourceCodeRetention: 'EVERY_BUILD'
          )
          publishHTML(target: [
            reportName: 'Informe de cobertura', reportDir: 'coverage/lcov-report',
            reportFiles: 'index.html', keepAll: true, alwaysLinkToLastBuild: true, allowMissing: true
          ])
        }
      }
    }

    stage('Análisis SonarQube') {
      steps {
        withSonarQubeEnv('sonarqube') {
          sh "${tool 'sonar-scanner'}/bin/sonar-scanner -Dsonar.projectVersion=${IMAGE_TAG}"
        }
      }
    }

    stage('Quality Gate') {
      steps {
        // SonarQube avisa a Jenkins por webhook cuando termina de procesar el análisis
        timeout(time: 5, unit: 'MINUTES') {
          waitForQualityGate abortPipeline: true
        }
      }
    }

    stage('Build imagen Docker') {
      steps {
        sh '''
          docker build \
            --pull \
            --build-arg VERSION="$IMAGE_TAG" \
            --build-arg REVISION="$GIT_COMMIT" \
            --build-arg CREATED="$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
            -t "$IMAGE_NAME:$IMAGE_TAG" .
        '''
      }
    }

    stage('Análisis Trivy') {
      steps {
        // Informe HTML completo (no corta el pipeline)
        sh '''
          docker run --rm \
            -v /var/run/docker.sock:/var/run/docker.sock \
            -v "$TRIVY_CACHE":/root/.cache \
            "$TRIVY_IMAGE" image --quiet --scanners vuln \
            --format template --template "@contrib/html.tpl" \
            "$IMAGE_NAME:$IMAGE_TAG" > trivy-report.html
        '''
        // Puerta de seguridad: falla si hay vulnerabilidades HIGH o CRITICAL con parche disponible
        sh '''
          docker run --rm \
            -v /var/run/docker.sock:/var/run/docker.sock \
            -v "$TRIVY_CACHE":/root/.cache \
            "$TRIVY_IMAGE" image --quiet --scanners vuln \
            --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 \
            "$IMAGE_NAME:$IMAGE_TAG"
        '''
      }
      post {
        always {
          publishHTML(target: [
            reportName: 'Informe de Trivy', reportDir: '.', reportFiles: 'trivy-report.html',
            keepAll: true, alwaysLinkToLastBuild: true, allowMissing: true
          ])
        }
      }
    }

    stage('Push a DockerHub') {
      when {
        branch 'main'
      }
      // GitHub Actions publica <versión>-<commit> y latest; Jenkins publica la misma
      // imagen con el sufijo -jenkins para que cada etiqueta diga de qué pipeline sale
      // y un pipeline no sobrescriba lo que ha publicado el otro.
      steps {
        withCredentials([usernamePassword(credentialsId: 'dockerhub',
                                          usernameVariable: 'DOCKERHUB_USER',
                                          passwordVariable: 'DOCKERHUB_TOKEN')]) {
          sh '''
            echo "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USER" --password-stdin
            docker tag "$IMAGE_NAME:$IMAGE_TAG" "$IMAGE_NAME:$IMAGE_TAG-jenkins"
            docker push "$IMAGE_NAME:$IMAGE_TAG-jenkins"
          '''
        }
      }
      post {
        always {
          sh 'docker logout || true'
        }
      }
    }
  }

  post {
    success {
      echo "Pipeline correcto: ${IMAGE_NAME}:${IMAGE_TAG}"
    }
    failure {
      echo 'El pipeline ha fallado: revisa la etapa marcada en rojo.'
    }
    cleanup {
      // Borra las imágenes locales y el workspace para no acumular espacio en el host
      sh '''
        docker rmi "$IMAGE_NAME:$IMAGE_TAG" "$IMAGE_NAME:$IMAGE_TAG-jenkins" 2>/dev/null || true
        docker image prune -f --filter "label=org.opencontainers.image.title=api-notas" || true
      '''
      cleanWs()
    }
  }
}
