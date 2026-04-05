Deployment readiness checklist

Current status:
- Dockerfiles aligned with the current monorepo structure
- Health endpoints exist for active services
- Shared event contracts are in place
- Root build passes

Before Kubernetes deployment:
- Validate each Docker image builds successfully
- Decide whether infrastructure stays external to the cluster or moves in-cluster
- Create Helm values for local, staging, and production
- Add readiness/liveness probes to manifests
- Define secrets handling strategy for JWT, database, Redis, and Kafka

Suggested image build commands:
- `docker build -f apps/gateway/Dockerfile -t saas/gateway:latest .`
- `docker build -f apps/auth-svc/Dockerfile -t saas/auth-svc:latest .`
- `docker build -f apps/tenant-svc/Dockerfile -t saas/tenant-svc:latest .`
- `docker build -f apps/user-svc/Dockerfile -t saas/user-svc:latest .`
- `docker build -f apps/notification-svc/Dockerfile -t saas/notification-svc:latest .`
