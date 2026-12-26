# Deploy

Life Hub runs on the same server as Gatehouse and is reached only through Tailscale.

## How a version gets there

1. A pull request from `staging` to `main` is merged.
2. The release workflow runs CI, builds the images and, only when everything passed, points the `production` tag to them.
3. The server looks for that tag every minute and runs `deploy.sh`: it saves a copy of the database, migrates it, starts the new copy next to the old one, waits for it to be healthy and only then stops the old one.

If the new copy does not become healthy, the old one keeps serving and the phone gets an alert.

## First install

1. Copy this folder to `/opt/life-hub`, create `.env` from `.env.example` and run `chmod 600 .env`.
2. Copy `alerts.env` from `/opt/gatehouse` to receive the alerts.
3. The containers read the signing keys from Gatehouse through the host. Let their network reach it: `ufw allow from 172.30.91.0/24 to any port 443 proto tcp`.
4. Add the site from `Caddyfile.example` to the Caddyfile and reload Caddy.
5. Copy `systemd/` to `/etc/systemd/system` and enable `life-hub-deploy.timer` and `life-hub-watch.timer`.

The database only holds the last requests and 24 hours of measurements, so the copies made before each deploy are its only backup.
