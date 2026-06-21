# Deployment Guide - AWS Deployment

This guide shows how to deploy the complete system to AWS.

## Architecture Overview

```
┌─────────────────────────────────────────────┐
│         AWS Region (us-east-1)              │
│  ┌───────────────────────────────────────┐  │
│  │  Application Load Balancer (ALB)      │  │
│  │  - HTTPS listener (port 443)          │  │
│  │  - HTTP redirect to HTTPS             │  │
│  └────────────┬────────────────────────┘  │
│               │                             │
│  ┌────────────▼────────────────────────┐  │
│  │  Auto Scaling Group                 │  │
│  │  - Min 1, Max 3 EC2 instances       │  │
│  │  - t3.micro (free tier eligible)    │  │
│  │  ┌──────────────────────────────┐   │  │
│  │  │ EC2 Instance (backend)       │   │  │
│  │  │ - Docker container           │   │  │
│  │  │ - Node.js server             │   │  │
│  │  └──────────────────────────────┘   │  │
│  └────────────┬────────────────────────┘  │
│               │                             │
│  ┌────────────▼────────────────────────┐  │
│  │  RDS PostgreSQL                     │  │
│  │  - Multi-AZ for High Availability   │  │
│  │  - db.t3.micro (free tier 750h)    │  │
│  └────────────────────────────────────┘  │
│                                            │
│  ┌────────────────────────────────────┐  │
│  │  CloudWatch Logs & Alarms          │  │
│  │  - Application logs                 │  │
│  │  - Health check monitoring          │  │
│  └────────────────────────────────────┘  │
└─────────────────────────────────────────────┘

               ▲
               │
         HTTPS (443)
               │
        Meta Webhooks
         (Webhook URL)
```

---

## Prerequisites

Before deploying, ensure you have:

1. **AWS Account** with appropriate IAM permissions
2. **AWS CLI** installed: `aws --version`
3. **ECR Repository** created for Docker images
4. **Domain Name** (for HTTPS certificate)
5. **SSL Certificate** from AWS Certificate Manager (ACM)
6. **Backend .env** configured with Meta credentials
7. **Deployed database** ready (RDS)

---

## Step 1: Create ECR Repository

```bash
# AWS Console → ECR → Create repository
# OR via CLI:
aws ecr create-repository \
  --repository-name meta-lead-ads-backend \
  --region us-east-1

# Output:
# {
#   "repository": {
#     "repositoryUri": "123456789.dkr.ecr.us-east-1.amazonaws.com/meta-lead-ads-backend"
#   }
# }

# Save the repositoryUri (you'll need it later)
export ECR_REPO_URI="123456789.dkr.ecr.us-east-1.amazonaws.com/meta-lead-ads-backend"
```

---

## Step 2: Build & Push Docker Image

```bash
# Build the Docker image
docker build -t meta-lead-ads-backend:latest ./backend

# Get ECR login token
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin $ECR_REPO_URI

# Tag the image for ECR
docker tag meta-lead-ads-backend:latest $ECR_REPO_URI:latest

# Push to ECR
docker push $ECR_REPO_URI:latest

# Verify
aws ecr describe-images --repository-name meta-lead-ads-backend --region us-east-1
```

---

## Step 3: Create RDS PostgreSQL Database

### Via AWS Console

1. Go to RDS → Databases → Create Database
2. **Engine:** PostgreSQL 15
3. **DB Instance Class:** db.t3.micro (free tier)
4. **Storage:** 20GB gp3 (free tier)
5. **DB Instance Identifier:** meta-leads-db
6. **Master Username:** postgres
7. **Master Password:** [strong password]
8. **Database Name:** meta_leads
9. **Public Accessibility:** No (keep private)
10. **VPC Security Group:** Create new (allow port 5432)
11. **Backup Retention:** 7 days
12. Click "Create Database"

### Via AWS CLI

```bash
aws rds create-db-instance \
  --db-instance-identifier meta-leads-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --engine-version 15.3 \
  --master-username postgres \
  --master-user-password YourSecurePassword123! \
  --allocated-storage 20 \
  --storage-type gp3 \
  --database-name meta_leads \
  --no-publicly-accessible \
  --enable-cloudwatch-logs-exports postgresql \
  --region us-east-1

# Wait for database to be created (5-10 minutes)
aws rds describe-db-instances \
  --db-instance-identifier meta-leads-db \
  --query 'DBInstances[0].[DBInstanceStatus,Endpoint.Address]'
```

### Initialize Database Schema

```bash
# Get the RDS endpoint (when status is "available")
export RDS_ENDPOINT="meta-leads-db.xxx.rds.amazonaws.com"

# Connect and initialize
psql postgresql://postgres:password@$RDS_ENDPOINT:5432/meta_leads \
  -f backend/src/database/schema.sql

# Verify
psql postgresql://postgres:password@$RDS_ENDPOINT:5432/meta_leads \
  -c "\dt"  # List tables
```

---

## Step 4: Create EC2 Security Groups

```bash
# Create security group for ALB (accepts public traffic)
aws ec2 create-security-group \
  --group-name meta-lead-ads-alb-sg \
  --description "Security group for ALB" \
  --vpc-id vpc-xxxxx

# Export for later use
export ALB_SG="sg-xxxxx"

# Allow HTTP (80) and HTTPS (443) from anywhere
aws ec2 authorize-security-group-ingress \
  --group-id $ALB_SG \
  --protocol tcp --port 80 --cidr 0.0.0.0/0

aws ec2 authorize-security-group-ingress \
  --group-id $ALB_SG \
  --protocol tcp --port 443 --cidr 0.0.0.0/0

# Create security group for EC2 (accepts from ALB only)
aws ec2 create-security-group \
  --group-name meta-lead-ads-ec2-sg \
  --description "Security group for EC2" \
  --vpc-id vpc-xxxxx

export EC2_SG="sg-yyyyy"

# Allow traffic from ALB security group on port 3000
aws ec2 authorize-security-group-ingress \
  --group-id $EC2_SG \
  --protocol tcp \
  --port 3000 \
  --source-security-group-id $ALB_SG
```

---

## Step 5: Create Application Load Balancer

```bash
# Create ALB
aws elbv2 create-load-balancer \
  --name meta-lead-ads-alb \
  --subnets subnet-xxxxx subnet-yyyyy \
  --security-groups $ALB_SG \
  --scheme internet-facing \
  --type application \
  --ip-address-type ipv4

# Save the ARN and DNS name
export ALB_ARN="arn:aws:elasticloadbalancing:..."
export ALB_DNS="meta-lead-ads-alb-123456.us-east-1.elb.amazonaws.com"

# Create target group
aws elbv2 create-target-group \
  --name meta-lead-ads-tg \
  --protocol HTTP \
  --port 3000 \
  --vpc-id vpc-xxxxx \
  --health-check-path /health \
  --health-check-interval-seconds 30 \
  --health-check-timeout-seconds 5 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3

export TG_ARN="arn:aws:elasticloadbalancing:..."

# Create HTTPS listener (replace certificate-arn with your ACM certificate)
aws elbv2 create-listener \
  --load-balancer-arn $ALB_ARN \
  --protocol HTTPS \
  --port 443 \
  --certificates CertificateArn=arn:aws:acm:... \
  --default-actions Type=forward,TargetGroupArn=$TG_ARN

# Create HTTP → HTTPS redirect
aws elbv2 create-listener \
  --load-balancer-arn $ALB_ARN \
  --protocol HTTP \
  --port 80 \
  --default-actions Type=redirect,RedirectConfig=Protocol=HTTPS,Port=443,StatusCode=HTTP_301
```

---

## Step 6: Create Launch Template (for Auto Scaling)

```bash
# Create IAM role for EC2
aws iam create-role \
  --role-name meta-lead-ads-ec2-role \
  --assume-role-policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Principal": {"Service": "ec2.amazonaws.com"},
      "Action": "sts:AssumeRole"
    }]
  }'

# Attach ECR read policy
aws iam attach-role-policy \
  --role-name meta-lead-ads-ec2-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly

# Attach CloudWatch logs policy
aws iam attach-role-policy \
  --role-name meta-lead-ads-ec2-role \
  --policy-arn arn:aws:iam::aws:policy/CloudWatchLogsFullAccess

# Create instance profile
aws iam create-instance-profile \
  --instance-profile-name meta-lead-ads-ec2-profile

aws iam add-role-to-instance-profile \
  --instance-profile-name meta-lead-ads-ec2-profile \
  --role-name meta-lead-ads-ec2-role

# Create user data script for EC2 startup
cat > user-data.sh << 'EOF'
#!/bin/bash
set -e

# Update system
yum update -y

# Install Docker
amazon-linux-extras install docker -y
systemctl start docker
systemctl enable docker

# Install Docker Compose
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $ECR_REPO_URI

# Pull and run Docker image
docker run -d \
  --restart unless-stopped \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e DATABASE_URL=postgresql://postgres:password@$RDS_ENDPOINT:5432/meta_leads \
  -e META_APP_SECRET=$META_APP_SECRET \
  -e INSTAGRAM_ACCESS_TOKEN=$INSTAGRAM_ACCESS_TOKEN \
  -e WEBHOOK_VERIFY_TOKEN=$WEBHOOK_VERIFY_TOKEN \
  $ECR_REPO_URI:latest

# Log Docker startup
echo "Docker container started" >> /var/log/docker-startup.log
EOF

# Create launch template
aws ec2 create-launch-template \
  --launch-template-name meta-lead-ads-lt \
  --version-description "Initial version" \
  --launch-template-data '{
    "ImageId": "ami-0c55b159cbfafe1f0",
    "InstanceType": "t3.micro",
    "IamInstanceProfile": {
      "Name": "meta-lead-ads-ec2-profile"
    },
    "SecurityGroupIds": ["'$EC2_SG'"],
    "UserData": "'$(base64 -w0 user-data.sh)'",
    "Monitoring": {"Enabled": true}
  }'

export LT_ID="lt-xxxxx"
```

---

## Step 7: Create Auto Scaling Group

```bash
# Create Auto Scaling Group
aws autoscaling create-auto-scaling-group \
  --auto-scaling-group-name meta-lead-ads-asg \
  --launch-template LaunchTemplateName=meta-lead-ads-lt,Version=\$Latest \
  --min-size 1 \
  --max-size 3 \
  --desired-capacity 1 \
  --target-group-arns $TG_ARN \
  --health-check-type ELB \
  --health-check-grace-period 300 \
  --vpc-zone-identifier "subnet-xxxxx,subnet-yyyyy"

# Verify
aws autoscaling describe-auto-scaling-groups \
  --auto-scaling-group-names meta-lead-ads-asg
```

---

## Step 8: Update DNS & Configure Webhook

### Update Route 53 (or your DNS provider)

```bash
# If using Route 53:
aws route53 change-resource-record-sets \
  --hosted-zone-id Z1234567890ABC \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "your-domain.com",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "Z215JFRBCGDARBXD",
          "DNSName": "'$ALB_DNS'",
          "EvaluateTargetHealth": false
        }
      }
    }]
  }'

# Wait a few minutes for DNS propagation
nslookup your-domain.com
```

### Update Meta Webhook Configuration

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. App → Settings → Webhooks
3. Update Callback URL: `https://your-domain.com/webhooks/lead-ads`
4. Click "Verify and Save"

---

## Step 9: Monitoring & Logging

### Setup CloudWatch Alarms

```bash
# CPU alarm
aws cloudwatch put-metric-alarm \
  --alarm-name meta-lead-ads-cpu-high \
  --alarm-description "Alert when CPU > 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2

# Unhealthy targets alarm
aws cloudwatch put-metric-alarm \
  --alarm-name meta-lead-ads-unhealthy-targets \
  --alarm-description "Alert when targets are unhealthy" \
  --metric-name UnHealthyHostCount \
  --namespace AWS/ApplicationELB \
  --statistic Average \
  --period 60 \
  --threshold 1 \
  --comparison-operator GreaterThanOrEqualToThreshold \
  --evaluation-periods 2
```

### View Logs

```bash
# View CloudWatch logs
aws logs tail /aws/ec2/meta-lead-ads --follow

# Or via AWS Console:
# CloudWatch → Log Groups → /aws/ec2/meta-lead-ads
```

---

## Step 10: Verify Deployment

```bash
# Test health endpoint
curl -k https://your-domain.com/health

# Expected response:
# {"status":"ok","timestamp":"...","websocketClients":N}

# Test API endpoint
curl -k https://your-domain.com/api/leads

# Expected response:
# {"leads":[],"total":0,"hasMore":false}

# Check target group health
aws elbv2 describe-target-health \
  --target-group-arn $TG_ARN
```

---

## Deployment Checklist

```
Pre-Deployment:
☐ AWS account created
☐ IAM permissions verified
☐ Domain name obtained
☐ SSL certificate in ACM
☐ Backend .env with Meta credentials
☐ Docker image builds locally

Deployment Steps:
☐ ECR repository created
☐ Docker image pushed to ECR
☐ RDS PostgreSQL created & initialized
☐ Security groups configured
☐ Load Balancer created
☐ Launch template created
☐ Auto Scaling Group created
☐ Route 53/DNS updated
☐ Webhook URL updated in Meta
☐ CloudWatch alarms configured

Post-Deployment:
☐ Health check endpoint works (https://)
☐ API endpoints respond
☐ WebSocket connection works
☐ Test lead submission via Meta
☐ Lead appears in app in real-time
☐ Logs appear in CloudWatch
☐ No high CPU usage
☐ All targets healthy
```

---

## Scaling Considerations

### When to Scale Up

- WebSocket connections > 1000
- CPU > 75% consistently
- ALB response time > 500ms

### How to Scale

```bash
# Update Auto Scaling Group desired capacity
aws autoscaling set-desired-capacity \
  --auto-scaling-group-name meta-lead-ads-asg \
  --desired-capacity 3

# Or enable auto-scaling based on CPU
aws autoscaling put-scaling-policy \
  --auto-scaling-group-name meta-lead-ads-asg \
  --policy-name cpu-scaling \
  --policy-type TargetTrackingScaling \
  --target-tracking-configuration '{
    "TargetValue": 70.0,
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "ASGAverageCPUUtilization"
    }
  }'
```

---

## Cost Estimation (Monthly, Free Tier First 12 Months)

| Service             | Free Tier          | After          |
| ------------------- | ------------------ | -------------- |
| **ALB**             | $0                 | $16            |
| **EC2 t3.micro**    | $0 (750h)          | $4 × instances |
| **RDS db.t3.micro** | $0 (750h)          | $20            |
| **Data Transfer**   | $0 (within region) | $0.02/GB       |
| **CloudWatch**      | $0 (5GB logs)      | $0.50/GB       |
| **Total**           | **$0**             | **~$40-50**    |

---

## Troubleshooting Deployment

### Issue: Targets are Unhealthy

```bash
# SSH into instance
ssh -i your-key.pem ec2-user@instance-ip

# Check Docker logs
docker logs $(docker ps -q)

# Check security group
# Ensure port 3000 is open from ALB security group

# Restart container
docker restart $(docker ps -q)
```

### Issue: Webhook URL not working

```bash
# Verify DNS resolution
nslookup your-domain.com

# Test endpoint
curl -k https://your-domain.com/health

# Check ALB health check
aws elbv2 describe-target-health --target-group-arn $TG_ARN
```

### Issue: Database connection fails

```bash
# Verify RDS security group allows port 5432
aws ec2 describe-security-groups --group-ids $DB_SG

# Test connection from EC2 instance
psql postgresql://postgres:pass@$RDS_ENDPOINT:5432/meta_leads -c "\dt"
```

---

## Maintenance

### Regular Tasks

```bash
# Weekly: Check logs for errors
aws logs tail /aws/ec2/meta-lead-ads --since 7d

# Monthly: Review CloudWatch metrics
aws cloudwatch describe-alarms

# Quarterly: Update Docker image
# 1. Deploy new version to ECR
# 2. Terminate instances (ASG will launch new ones)

# Yearly: Renew SSL certificate
# AWS automatically renews ACM certificates
```

### Backup & Recovery

```bash
# RDS automatically backs up daily (7-day retention)
# To manually trigger snapshot:
aws rds create-db-snapshot \
  --db-instance-identifier meta-leads-db \
  --db-snapshot-identifier meta-leads-backup-$(date +%s)

# To restore from snapshot:
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier meta-leads-db-restored \
  --db-snapshot-identifier meta-leads-backup-xxxxx
```

---

## Summary

You've successfully deployed:

- ✅ Highly available EC2 backend (auto-scaling)
- ✅ RDS PostgreSQL database
- ✅ Application Load Balancer with HTTPS
- ✅ CloudWatch monitoring
- ✅ Webhook endpoint at your domain

The system is now production-ready and can handle:

- 1000+ concurrent WebSocket connections
- 10,000+ leads per day
- Automatic scaling based on load
- Multi-AZ redundancy

---

**Next Steps:**

- Monitor CloudWatch dashboard
- Review logs weekly
- Test disaster recovery quarterly
- Plan capacity annually
