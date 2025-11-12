pipeline {
  agent any

  environment {
    // Configure these in Jenkins credentials or as environment variables
    DOCKER_REGISTRY = credentials('docker-registry-url') // e.g., docker.io/myusername
    DOCKER_CREDENTIALS = credentials('docker-registry-credentials')
    KUBECONFIG = credentials('kubeconfig-file')
    GIT_REPO = 'https://github.com/mohitgawande21/AG-Grid-Dashboard.git'
    GIT_BRANCH = 'master'
    APP_NAME = 'ag-grid-dashboard'
    NAMESPACE = 'default'
    IMAGE_TAG = "${BUILD_NUMBER}"
  }

  options {
    // Keep only last 10 builds
    buildDiscarder(logRotator(numToKeepStr: '10', artifactNumToKeepStr: '5'))
    // Add timestamps to console output
    timestamps()
    // Timeout after 30 minutes
    timeout(time: 30, unit: 'MINUTES')
  }

  stages {
    stage('Checkout') {
      steps {
        echo '=== Checking out source code ==='
        checkout([
          $class: 'GitSCM',
          branches: [[name: "${GIT_BRANCH}"]],
          userRemoteConfigs: [[url: "${GIT_REPO}"]]
        ])
        sh 'git log --oneline -1'
      }
    }

    stage('Build & Test') {
      steps {
        echo '=== Installing dependencies and running tests ==='
        sh '''
          npm ci
          npm run build
          # Uncomment if you add tests later
          # npm test -- --coverage --watchAll=false
        '''
      }
    }

    stage('SonarQube Analysis') {
      steps {
        echo '=== Running code quality checks (optional) ==='
        // Uncomment if you have SonarQube configured
        // sh 'npm run lint'
      }
    }

    stage('Build Docker Image') {
      steps {
        echo '=== Building Docker image ==='
        script {
          sh '''
            docker build -t ${DOCKER_REGISTRY}/${APP_NAME}:${IMAGE_TAG} .
            docker tag ${DOCKER_REGISTRY}/${APP_NAME}:${IMAGE_TAG} ${DOCKER_REGISTRY}/${APP_NAME}:latest
          '''
        }
      }
    }

    stage('Push to Registry') {
      steps {
        echo '=== Pushing Docker image to registry ==='
        script {
          sh '''
            echo ${DOCKER_CREDENTIALS_PSW} | docker login -u ${DOCKER_CREDENTIALS_USR} --password-stdin ${DOCKER_REGISTRY}
            docker push ${DOCKER_REGISTRY}/${APP_NAME}:${IMAGE_TAG}
            docker push ${DOCKER_REGISTRY}/${APP_NAME}:latest
          '''
        }
      }
    }

    stage('Deploy to Kubernetes') {
      steps {
        echo '=== Deploying to Kubernetes cluster ==='
        script {
          sh '''
            # Set kubeconfig
            export KUBECONFIG=${KUBECONFIG}

            # Update deployment with new image
            kubectl set image deployment/${APP_NAME} \
              ${APP_NAME}=${DOCKER_REGISTRY}/${APP_NAME}:${IMAGE_TAG} \
              -n ${NAMESPACE} \
              --record

            # Wait for rollout to complete (timeout 5 minutes)
            kubectl rollout status deployment/${APP_NAME} -n ${NAMESPACE} --timeout=5m
          '''
        }
      }
    }

    stage('Smoke Tests') {
      steps {
        echo '=== Running smoke tests ==='
        script {
          sh '''
            # Get service URL
            SERVICE_IP=$(kubectl get svc ag-grid-dashboard-service -n ${NAMESPACE} -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
            
            # Wait for service to be ready
            for i in {1..30}; do
              if curl -f http://${SERVICE_IP}/health; then
                echo "Service is healthy"
                exit 0
              fi
              echo "Waiting for service... (attempt $i/30)"
              sleep 5
            done
            
            echo "Service health check failed"
            exit 1
          '''
        }
      }
    }
  }

  post {
    always {
      echo '=== Pipeline execution completed ==='
      cleanWs()
    }
    success {
      echo '✓ Build successful!'
      // Optional: Send success notification (Slack, email, etc.)
    }
    failure {
      echo '✗ Build failed!'
      // Optional: Send failure notification
    }
  }
}
