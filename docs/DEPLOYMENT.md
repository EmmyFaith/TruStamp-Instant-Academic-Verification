# TruStamp Deployment Guide

This guide covers deploying the TruStamp application to production environments.

## Overview

TruStamp consists of multiple components that need to be deployed:

1. **Frontend** - React web application
2. **Backend API** - Node.js REST API
3. **Smart Contracts** - Stellar blockchain contracts
4. **Database** - MongoDB
5. **Digital Wallet** - Mobile application

## Prerequisites

- Docker and Docker Compose
- Kubernetes cluster (optional)
- MongoDB Atlas or self-hosted MongoDB
- Stellar network access
- SSL certificates
- Domain names

## Environment Setup

### Production Environment Variables

Create `.env.production` files for each service:

#### Backend (.env.production)
```bash
# Server Configuration
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://app.trustamp.io

# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/trustamp

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d

# Stellar
STELLAR_NETWORK=PUBLIC
STELLAR_BASE_FEE=100
STELLAR_TIMEOUT=30
CERTIFICATE_CONTRACT_ADDRESS=YOUR_CONTRACT_ADDRESS
CERTIFICATE_ASSET_ISSUER=YOUR_ASSET_ISSUER

# Logging
LOG_LEVEL=info

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_PATH=/app/uploads

# Email (for notifications)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key

# Monitoring
SENTRY_DSN=your_sentry_dsn
NEW_RELIC_LICENSE_KEY=your_new_relic_key
```

#### Frontend (.env.production)
```bash
REACT_APP_API_URL=https://api.trustamp.io/api
REACT_APP_STELLAR_NETWORK=PUBLIC
REACT_APP_CONTRACT_ADDRESS=YOUR_CONTRACT_ADDRESS
REACT_APP_VERSION=1.0.0
```

## Deployment Options

### Option 1: Docker Compose (Simplified)

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./ssl:/etc/ssl/certs
    environment:
      - NODE_ENV=production
    depends_on:
      - backend

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
    env_file:
      - ./backend/.env.production
    depends_on:
      - mongodb
    volumes:
      - ./uploads:/app/uploads

  mongodb:
    image: mongo:6.0
    ports:
      - "27017:27017"
    environment:
      - MONGO_INITDB_ROOT_USERNAME=admin
      - MONGO_INITDB_ROOT_PASSWORD=secure_password
    volumes:
      - mongodb_data:/data/db
      - ./mongo-init.js:/docker-entrypoint-initdb.d/mongo-init.js:ro

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/ssl/certs:ro
    depends_on:
      - frontend
      - backend

volumes:
  mongodb_data:
```

#### Dockerfiles

**Frontend Dockerfile.prod**:
```dockerfile
# Build stage
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"]
```

**Backend Dockerfile.prod**:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 5000
USER node
CMD ["npm", "start"]
```

#### Deploy with Docker Compose
```bash
# Build and deploy
docker-compose -f docker-compose.prod.yml up -d --build

# Check status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f backend
```

### Option 2: Kubernetes (Production)

Create Kubernetes manifests:

#### Namespace
```yaml
# namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: trustamp
```

#### ConfigMap
```yaml
# configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: trustamp-config
  namespace: trustamp
data:
  NODE_ENV: "production"
  PORT: "5000"
  LOG_LEVEL: "info"
```

#### Secret
```yaml
# secret.yaml
apiVersion: v1
kind: Secret
metadata:
  name: trustamp-secrets
  namespace: trustamp
type: Opaque
data:
  mongodb-uri: <base64-encoded-uri>
  jwt-secret: <base64-encoded-secret>
  stellar-secret: <base64-encoded-stellar-secret>
```

#### Backend Deployment
```yaml
# backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: trustamp-backend
  namespace: trustamp
spec:
  replicas: 3
  selector:
    matchLabels:
      app: trustamp-backend
  template:
    metadata:
      labels:
        app: trustamp-backend
    spec:
      containers:
      - name: backend
        image: trustamp/backend:latest
        ports:
        - containerPort: 5000
        envFrom:
        - configMapRef:
            name: trustamp-config
        - secretRef:
            name: trustamp-secrets
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: trustamp-backend-service
  namespace: trustamp
spec:
  selector:
    app: trustamp-backend
  ports:
  - protocol: TCP
    port: 5000
    targetPort: 5000
  type: ClusterIP
```

#### Frontend Deployment
```yaml
# frontend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: trustamp-frontend
  namespace: trustamp
spec:
  replicas: 2
  selector:
    matchLabels:
      app: trustamp-frontend
  template:
    metadata:
      labels:
        app: trustamp-frontend
    spec:
      containers:
      - name: frontend
        image: trustamp/frontend:latest
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"
---
apiVersion: v1
kind: Service
metadata:
  name: trustamp-frontend-service
  namespace: trustamp
spec:
  selector:
    app: trustamp-frontend
  ports:
  - protocol: TCP
    port: 80
    targetPort: 80
  type: ClusterIP
```

#### Ingress
```yaml
# ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: trustamp-ingress
  namespace: trustamp
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
spec:
  tls:
  - hosts:
    - trustamp.io
    - api.trustamp.io
    secretName: trustamp-tls
  rules:
  - host: trustamp.io
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: trustamp-frontend-service
            port:
              number: 80
  - host: api.trustamp.io
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: trustamp-backend-service
            port:
              number: 5000
```

#### Deploy to Kubernetes
```bash
# Apply all manifests
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n trustamp
kubectl get services -n trustamp
kubectl get ingress -n trustamp

# View logs
kubectl logs -f deployment/trustamp-backend -n trustamp
```

### Option 3: Cloud Services

#### AWS Deployment
```bash
# Build and push to ECR
aws ecr get-login-password --region us-west-2 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-west-2.amazonaws.com

docker build -t trustamp-backend ./backend
docker tag trustamp-backend:latest <account-id>.dkr.ecr.us-west-2.amazonaws.com/trustamp-backend:latest
docker push <account-id>.dkr.ecr.us-west-2.amazonaws.com/trustamp-backend:latest

# Deploy with ECS
aws ecs create-service --cluster trustamp --service-name backend --task-definition backend-task --desired-count 3
```

#### Google Cloud Platform
```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/project-id/trustamp-backend ./backend

# Deploy to Cloud Run
gcloud run deploy trustamp-backend --image gcr.io/project-id/trustamp-backend --platform managed
```

## Smart Contract Deployment

### Testnet Deployment
```bash
cd smart-contracts

# Build contracts
cargo build --target wasm32-unknown-unknown --release

# Deploy to testnet
npm run deploy:testnet

# Verify deployment
npm run verify:testnet
```

### Mainnet Deployment
```bash
# Deploy to mainnet (requires careful testing)
npm run deploy:mainnet

# Verify deployment
npm run verify:mainnet

# Update frontend configuration
echo "REACT_APP_CONTRACT_ADDRESS=NEW_CONTRACT_ADDRESS" >> frontend/.env.production
```

## Database Setup

### MongoDB Atlas (Recommended)
1. Create MongoDB Atlas account
2. Create cluster (M10+ for production)
3. Configure network access
4. Create database user
5. Get connection string
6. Update environment variables

### Self-Hosted MongoDB
```bash
# Create replica set
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=secure_password \
  -v mongodb_data:/data/db \
  mongo:6.0 --replSet rs0

# Initialize replica set
docker exec mongodb mongo --eval "rs.initiate()"
```

## SSL/TLS Configuration

### Let's Encrypt (Recommended)
```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get certificates
sudo certbot --nginx -d trustamp.io -d api.trustamp.io

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### Manual SSL
```bash
# Generate private key
openssl genrsa -out private.key 2048

# Generate CSR
openssl req -new -key private.key -out certificate.csr

# Submit to CA and install certificates
```

## Monitoring and Logging

### Application Monitoring
```bash
# Sentry for error tracking
npm install @sentry/node

# New Relic for APM
npm install newrelic

# Prometheus metrics
npm install prom-client
```

### Log Management
```bash
# ELK Stack
docker-compose -f docker-compose.logging.yml up -d

# Or use managed services
# - LogDNA
# - Papertrail
# - Datadog Logs
```

## Performance Optimization

### Frontend Optimization
```bash
# Build optimized bundle
npm run build:prod

# Enable gzip compression
# Implement CDN
# Optimize images
# Use service workers
```

### Backend Optimization
```bash
# Enable compression
npm install compression

# Implement caching
npm install redis

# Use connection pooling
# Optimize database queries
# Implement rate limiting
```

## Security Hardening

### Network Security
```bash
# Configure firewall
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable

# Fail2ban
apt install fail2ban
```

### Application Security
```bash
# Security headers
npm install helmet

# Input validation
npm install joi

# Rate limiting
npm install express-rate-limit

# Dependencies security audit
npm audit fix
```

## Backup Strategy

### Database Backup
```bash
# MongoDB backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="$MONGODB_URI" --out="/backup/mongodb_$DATE"

# Upload to cloud storage
aws s3 cp "/backup/mongodb_$DATE" s3://trustamp-backups/mongodb/
```

### Application Backup
```bash
# Backup smart contracts
cp -r smart-contracts/ /backup/smart-contracts_$DATE/

# Backup configuration
cp -r .env* /backup/config_$DATE/
```

## Disaster Recovery

### Recovery Procedures
1. **Database Recovery**
   ```bash
   # Restore from backup
   mongorestore --uri="$MONGODB_URI" /backup/mongodb_latest/
   ```

2. **Application Recovery**
   ```bash
   # Redeploy application
   kubectl apply -f k8s/
   ```

3. **Smart Contract Recovery**
   ```bash
   # Re-deploy contracts if needed
   npm run deploy:mainnet
   ```

## Maintenance

### Regular Tasks
- Weekly security updates
- Monthly dependency updates
- Quarterly performance reviews
- Annual security audits

### Monitoring Alerts
- High error rates
- Slow response times
- Database connection issues
- SSL certificate expiry

## Troubleshooting

### Common Issues

#### Application Won't Start
```bash
# Check logs
docker-compose logs backend
kubectl logs deployment/trustamp-backend

# Check environment variables
docker exec backend env
kubectl describe pod backend-pod
```

#### Database Connection Issues
```bash
# Test connection
mongo "$MONGODB_URI"

# Check network
telnet mongodb-host 27017
```

#### Smart Contract Issues
```bash
# Verify contract deployment
stellar contract info --contract-id CONTRACT_ADDRESS

# Test contract functions
stellar contract invoke --contract-id CONTRACT_ADDRESS --function verify_certificate --arg 123
```

### Performance Issues
```bash
# Monitor resource usage
docker stats
kubectl top pods

# Database performance
db.runCommand({profile: 1})
```

## Rollback Procedures

### Application Rollback
```bash
# Docker Compose
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d --image trustamp/backend:previous

# Kubernetes
kubectl rollout undo deployment/trustamp-backend
```

### Database Rollback
```bash
# Restore from backup
mongorestore --uri="$MONGODB_URI" --drop /backup/mongodb_previous/
```

## Support Contacts

- **Technical Support**: tech-support@trustamp.io
- **Infrastructure Support**: infra@trustamp.io
- **Emergency Support**: emergency@trustamp.io

## Documentation

- [API Documentation](./API.md)
- [Smart Contract Docs](./SMART_CONTRACTS.md)
- [User Guide](./USER_GUIDE.md)
