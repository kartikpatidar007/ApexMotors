#!/usr/bin/env bash
# AWS Free Tier (Ubuntu 24.04 / 22.04 EC2 t2.micro or t3.micro) bootstrap script
# for Apex Motors Strapi 5 backend.
set -euo pipefail

echo "=== [1/5] Updating system packages ==="
sudo apt-get update -y
sudo apt-get install -y curl git build-essential nginx

echo "=== [2/5] Configuring 2 GB swap file (prevents OOM during Strapi build on 1 GB RAM) ==="
if [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
else
  echo "Swap file already exists, skipping."
fi

echo "=== [3/5] Installing Node.js 22 LTS and PM2 ==="
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
sudo npm install -g pm2

echo "=== [4/5] Configuring Nginx reverse proxy (port 80 -> 127.0.0.1:1337) ==="
sudo tee /etc/nginx/sites-available/apex-strapi >/dev/null <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:1337;
        proxy_http_version 1.1;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Server $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Host $http_host;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_pass_request_headers on;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/apex-strapi /etc/nginx/sites-enabled/apex-strapi
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl restart nginx

echo "=== [5/5] Bootstrap complete! ==="
echo "Next steps:"
echo "  1. Clone your repo into /home/ubuntu/OnlineCarShop"
echo "  2. Create /home/ubuntu/OnlineCarShop/backend/.env (see docs/deployment-guide.md)"
echo "  3. cd /home/ubuntu/OnlineCarShop/backend && npm ci && NODE_OPTIONS='--max-old-space-size=1536' npm run build"
echo "  4. pm2 start npm --name apex-strapi -- run start && pm2 save"
echo "  5. (Optional HTTPS with custom domain): sudo apt-get install -y certbot python3-certbot-nginx && sudo certbot --nginx -d api.yourdomain.com"
