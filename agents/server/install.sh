#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
[ "$(id -u)" = 0 ] || { echo "Run as root"; exit 1; }
[ -f /etc/life-hub/agent.env ] || { echo "Create /etc/life-hub/agent.env from agent.env.example first"; exit 1; }

id life-hub-agent > /dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin life-hub-agent
chown root:root /etc/life-hub/agent.env
chmod 600 /etc/life-hub/agent.env
install -d -m 755 /opt/life-hub-agent
install -m 644 life_hub_agent.py /opt/life-hub-agent/
install -m 644 life-hub-agent.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --quiet life-hub-agent
systemctl restart life-hub-agent
sleep 3
systemctl is-active life-hub-agent
