def runCmd(String command) {
  if (isUnix()) {
    sh command
  } else {
    bat """
      @echo off
      set "PATH=%PATH%;C:\\Users\\USER\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin;C:\\Program Files\\Docker\\Docker\\resources\\bin"
      ${command}
    """
  }
}

def composeCmd(String args) {
  if (isUnix()) {
    sh "docker compose ${args}"
  } else {
    runCmd("docker-compose ${args}")
  }
}

pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '15'))
  }

  triggers {
    githubPush()
  }

  parameters {
    booleanParam(
      name: 'DEPLOY_TO_SYSTEM',
      defaultValue: true,
      description: 'Deploy FreshMart via Docker Compose after build, tests, and SAST pass'
    )
    booleanParam(
      name: 'RUN_TRIVY_SCAN',
      defaultValue: false,
      description: 'Run optional Trivy container vulnerability scan via Docker'
    )
  }

  environment {
    IMAGE_TAG = "${env.BUILD_NUMBER}"
    POSTGRES_DB = 'freshmart'
    POSTGRES_USER = 'freshmart'
    POSTGRES_PASSWORD = credentials('freshmart-db-password')
    FRONTEND_PORT = '3000'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install Dependencies') {
      steps {
        dir('backend') {
          runCmd('npm ci')
        }
        dir('frontend') {
          runCmd('npm ci')
        }
      }
    }

    stage('Build Application & Docker Images') {
      steps {
        dir('frontend') {
          runCmd('npm run build')
        }
        runCmd("docker build -t freshmart-backend:${IMAGE_TAG} -t freshmart-backend:1.0.0 ./backend")
        runCmd("docker build -t freshmart-frontend:${IMAGE_TAG} -t freshmart-frontend:1.0.0 ./frontend")
      }
    }

    stage('Unit Tests') {
      parallel {
        stage('Backend Unit Tests') {
          steps {
            dir('backend') {
              runCmd('npx jest --runInBand --testPathIgnorePatterns=tests/integration --reporters=default --reporters=jest-junit')
            }
          }
          post {
            always {
              junit allowEmptyResults: true, testResults: 'backend/junit.xml'
            }
          }
        }
        stage('Frontend Unit Tests') {
          steps {
            dir('frontend') {
              runCmd('npm test')
            }
          }
        }
      }
    }

    stage('Integration Tests (PostgreSQL)') {
      steps {
        script {
          composeCmd('-p freshmart up -d postgres --wait')
          dir('backend') {
            if (isUnix()) {
              sh '''
                export STORAGE_MODE=postgres
                export DB_HOST=localhost
                export DB_PORT=5432
                export DB_NAME=${POSTGRES_DB}
                export DB_USER=${POSTGRES_USER}
                export DB_PASSWORD=${POSTGRES_PASSWORD}
                npx jest --runInBand tests/integration --reporters=default --reporters=jest-junit
              '''
            } else {
              bat '''
                set STORAGE_MODE=postgres
                set DB_HOST=localhost
                set DB_PORT=5432
                set DB_NAME=%POSTGRES_DB%
                set DB_USER=%POSTGRES_USER%
                set DB_PASSWORD=%POSTGRES_PASSWORD%
                npx jest --runInBand tests/integration --reporters=default --reporters=jest-junit
              '''
            }
          }
        }
      }
      post {
        always {
          junit allowEmptyResults: true, testResults: 'backend/junit.xml'
        }
      }
    }

    stage('Static Application Security Testing (SAST)') {
      steps {
        dir('backend') {
          runCmd('npm run lint:sast')
          runCmd('npm audit --omit=dev --audit-level=high')
        }
        dir('frontend') {
          runCmd('npm run lint:sast')
          runCmd('npm audit --omit=dev --audit-level=high')
        }
        script {
          if (params.RUN_TRIVY_SCAN) {
            runCmd("docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --exit-code 1 --severity HIGH,CRITICAL freshmart-backend:${IMAGE_TAG}")
            runCmd("docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --exit-code 1 --severity HIGH,CRITICAL freshmart-frontend:${IMAGE_TAG}")
          }
        }
      }
    }

    stage('Deploy to System') {
      when {
        expression { return params.DEPLOY_TO_SYSTEM != false }
      }
      steps {
        composeCmd('-p freshmart up -d --wait')
        script {
          if (isUnix()) {
            sh 'curl -fsS http://localhost:3000/api/health'
          } else {
            bat 'powershell -NoProfile -Command "(Invoke-RestMethod -Uri http://localhost:3000/api/health).status"'
          }
        }
      }
    }
  }

  post {
    success {
      echo "FreshMart pipeline build #${env.BUILD_NUMBER} succeeded."
    }
    failure {
      echo "FreshMart pipeline build #${env.BUILD_NUMBER} failed. Check unit tests, integration tests, or SAST output."
    }
  }
}
