# CI/CD Automation Setup: Jenkins, Docker & Kubernetes

This guide explains how to set up automated CI/CD for the AG Grid Dashboard using **Jenkins**, **Docker**, and **Kubernetes**.

## Architecture Overview

```
Git Push
   ↓
GitHub Webhook
   ↓
Jenkins Pipeline (Checkout → Build → Test → Docker Build/Push → K8s Deploy)
   ↓
Docker Registry (Docker Hub / ECR / GCR)
   ↓
Kubernetes Cluster (Deployment → Service → Ingress)
```

---

## Prerequisites

- **Jenkins** (2.350+) with Docker and kubectl installed
- **Docker** (20.10+) installed on Jenkins agent
- **Kubernetes Cluster** (EKS, GKE, AKS, or local minikube)
- **kubectl** configured with cluster access
- **Docker Registry** account (Docker Hub, AWS ECR, GCP GCR, etc.)
- **Git** repository hosting (GitHub, GitLab, Bitbucket)

---

## Step 1: Jenkins Setup

### 1.1 Install Jenkins Plugins

Log in to Jenkins → **Manage Jenkins** → **Manage Plugins** → Install these plugins:

- **Docker Pipeline** — for Docker integration
- **Kubernetes** — for K8s operations
- **GitHub Integration** — for webhook integration
- **Pipeline** — for declarative pipelines
- **Email Extension** — for notifications (optional)

### 1.2 Configure Global Credentials

Go to **Manage Jenkins** → **Manage Credentials** → **(global)** → **Add Credentials**

Add the following credentials:

#### a) Docker Registry Credentials

- Kind: **Username with password**
- Username: `your-docker-username`
- Password: `your-docker-password` (or personal access token)
- ID: `docker-registry-credentials`
- Description: `Docker Registry Credentials`

#### b) Docker Registry URL

- Kind: **Secret text**
- Secret: `docker.io/your-username` (or your registry URL)
- ID: `docker-registry-url`
- Description: `Docker Registry URL`

#### c) Kubernetes Config

- Kind: **Secret file**
- File: Upload your kubeconfig file (from `~/.kube/config`)
- ID: `kubeconfig-file`
- Description: `Kubernetes Config`

### 1.3 Create a Jenkins Job

1. Click **New Item**
2. Enter job name: `ag-grid-dashboard-pipeline`
3. Select **Pipeline**
4. Click **OK**
5. In **Pipeline** section:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: `https://github.com/mohitgawande21/AG-Grid-Dashboard.git`
   - Branch: `*/master`
   - Script Path: `Jenkinsfile`
6. Check **Poll SCM** or use GitHub webhook (recommended)
7. Click **Save**

### 1.4 Configure GitHub Webhook (Optional but Recommended)

In GitHub repository:

1. Go to **Settings** → **Webhooks** → **Add webhook**
2. Payload URL: `http://your-jenkins-url/github-webhook/`
3. Content type: `application/json`
4. Select **Just the push event**
5. Click **Add webhook**

Now, every git push will trigger the pipeline automatically.

---

## Step 2: Docker Configuration

### 2.1 Build and Test Locally

```powershell
# Build the Docker image
docker build -t ag-grid-dashboard:latest .

# Run locally
docker run -p 3000:80 ag-grid-dashboard:latest

# Visit http://localhost:3000
```

### 2.2 Using docker-compose

```powershell
# Start all services
docker-compose up --build

# Access the app at http://localhost:3000
```

### 2.3 Push to Registry

```powershell
# Log in to Docker Hub (or your registry)
docker login

# Tag the image
docker tag ag-grid-dashboard:latest your-username/ag-grid-dashboard:latest

# Push
docker push your-username/ag-grid-dashboard:latest
```

---

## Step 3: Kubernetes Setup

### 3.1 Prerequisites

Ensure your K8s cluster has:

- **nginx-ingress-controller** installed
- **cert-manager** (optional, for HTTPS/TLS)

Install nginx ingress controller:

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.1/deploy/static/provider/cloud/deploy.yaml
```

Install cert-manager (optional):

```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml
```

### 3.2 Create Namespace (Optional)

```bash
kubectl create namespace ag-grid
```

### 3.3 Configure Image Pull Secret (if private registry)

```bash
kubectl create secret docker-registry regcred \
  --docker-server=docker.io \
  --docker-username=your-username \
  --docker-password=your-password \
  --docker-email=your-email
```

### 3.4 Deploy Manually (for testing)

```bash
# Replace ${DOCKER_REGISTRY} and ${BUILD_NUMBER} with actual values
export DOCKER_REGISTRY="your-username"
export BUILD_NUMBER="1"

# Apply manifests
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml

# Verify deployment
kubectl get pods -l app=ag-grid-dashboard
kubectl get svc ag-grid-dashboard-service
kubectl get ingress ag-grid-dashboard-ingress
```

### 3.5 Update Ingress Domain

Edit `k8s/ingress.yaml` and replace `dashboard.example.com` with your actual domain:

```bash
# Or use sed to replace
sed -i 's/dashboard.example.com/your-domain.com/g' k8s/ingress.yaml
kubectl apply -f k8s/ingress.yaml
```

---

## Step 4: Jenkins Pipeline Execution

### 4.1 Trigger Pipeline

1. Go to your Jenkins job: `ag-grid-dashboard-pipeline`
2. Click **Build Now** (or let webhook trigger it on git push)
3. View build logs in real-time

### 4.2 Pipeline Stages Breakdown

| Stage                    | Action                                           |
| ------------------------ | ------------------------------------------------ |
| **Checkout**             | Clone repo from GitHub                           |
| **Build & Test**         | `npm ci`, `npm run build`, optionally `npm test` |
| **SonarQube Analysis**   | Code quality checks (optional)                   |
| **Build Docker Image**   | Create Docker image with app                     |
| **Push to Registry**     | Push image to Docker Hub / ECR / GCR             |
| **Deploy to Kubernetes** | Update K8s deployment with new image             |
| **Smoke Tests**          | Verify app is healthy via `/health` endpoint     |

### 4.3 Monitor Deployment

```bash
# Watch deployment rollout
kubectl rollout status deployment/ag-grid-dashboard -n default

# View pod logs
kubectl logs -f deployment/ag-grid-dashboard -n default

# Describe pod for events
kubectl describe pod <pod-name> -n default

# Get service details
kubectl get svc ag-grid-dashboard-service -n default
```

---

## Step 5: Environment Variables & Customization

### Jenkinsfile Environment Variables

Edit `Jenkinsfile` to customize:

```groovy
environment {
  DOCKER_REGISTRY = credentials('docker-registry-url')  // e.g., docker.io/username
  NAMESPACE = 'default'                                  // K8s namespace
  APP_NAME = 'ag-grid-dashboard'
  IMAGE_TAG = "${BUILD_NUMBER}"
}
```

### K8s Deployment Customization

Edit `k8s/deployment.yaml` to adjust:

```yaml
replicas: 3 # number of pod replicas
resources.requests.memory: "64Mi" # minimum memory
resources.limits.memory: "256Mi" # maximum memory
livenessProbe.initialDelaySeconds: 10 # startup grace period
```

---

## Step 6: Monitoring & Logging

### 6.1 View Logs

```bash
# Jenkins build logs
# Go to Jenkins UI → Job → Build → Console Output

# Kubernetes pod logs
kubectl logs -f deployment/ag-grid-dashboard -n default

# Last 100 lines
kubectl logs -n default deployment/ag-grid-dashboard --tail=100
```

### 6.2 Port Forward (for local testing)

```bash
# Forward local port 8000 to service port 80
kubectl port-forward svc/ag-grid-dashboard-service 8000:80 -n default

# Access at http://localhost:8000
```

### 6.3 Health Checks

The deployment includes:

- **Liveness Probe**: Restarts unhealthy pods
- **Readiness Probe**: Removes pods from traffic if not ready
- **Health Endpoint**: `/health` returns "healthy"

---

## Troubleshooting

### Jenkins Pipeline Fails at Docker Build

**Issue**: `docker: command not found`

**Solution**:

```bash
# Ensure Docker is installed on Jenkins agent
# Or use Jenkins Docker plugin

# Check Docker daemon is running
docker ps
```

### Kubernetes Deployment Fails

**Issue**: `ImagePullBackOff`

**Solution**:

```bash
# Check image exists in registry
docker images | grep ag-grid-dashboard

# Check pod events
kubectl describe pod <pod-name>

# Verify image pull secret (if private registry)
kubectl get secrets
```

### App Not Accessible

**Issue**: Cannot reach app via ingress

**Solution**:

```bash
# Check ingress configuration
kubectl get ingress -A
kubectl describe ingress ag-grid-dashboard-ingress

# Check ingress controller
kubectl get pods -n ingress-nginx

# Port forward for direct access
kubectl port-forward svc/ag-grid-dashboard-service 8000:80
```

---

## Next Steps

1. **Add Unit Tests**: Update `npm test` in Jenkinsfile
2. **Add HTTPS**: Configure TLS in Ingress + cert-manager
3. **Add Monitoring**: Integrate Prometheus, Grafana
4. **Add Notifications**: Slack/email alerts on build status
5. **Add Rollback**: Create rollback job in Jenkins

---

## Quick Reference Commands

```powershell
# Local testing
docker build -t ag-grid-dashboard .
docker-compose up --build

# Push to Docker Hub
docker tag ag-grid-dashboard:latest your-username/ag-grid-dashboard
docker push your-username/ag-grid-dashboard

# K8s deployment
kubectl apply -f k8s/
kubectl get pods
kubectl logs -f <pod-name>
kubectl port-forward svc/ag-grid-dashboard-service 8000:80

# Jenkins
# Trigger: Jenkins UI → Build Now (or git push with webhook)
# View logs: Jenkins UI → Job → Build → Console Output
```

---

## Support & Resources

- **Jenkins Docs**: https://www.jenkins.io/doc/
- **Docker Docs**: https://docs.docker.com/
- **Kubernetes Docs**: https://kubernetes.io/docs/
- **AG Grid**: https://www.ag-grid.com/

---

**Created**: November 2025  
**Repository**: https://github.com/mohitgawande21/AG-Grid-Dashboard
