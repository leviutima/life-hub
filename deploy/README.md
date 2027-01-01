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
5. Copy `systemd/` to `/etc/systemd/system` and enable `life-hub-deploy.timer`, `life-hub-watch.timer` and `life-hub-backup.timer`.

## App updates

- **Code of the app.** The release workflow bundles it into the backend image, without any address. When the phone asks, the backend adds the addresses of this server, signs the answer with `app/update-key.pem` and the app downloads it. Install the key once:

  ```sh
  mkdir -p /opt/life-hub/app/releases
  install -m 600 update-key.pem /opt/life-hub/app/update-key.pem
  ```

  The key must be readable by the user with id 1000, the one inside the container. Without it the phone is told there is nothing new.
- **Native part.** `app/scripts/publish-apk.sh` puts a signed APK in `app/releases` and the app offers to install it.

## Books

The files of the books are in `/opt/life-hub/books`. Create the folder before the first start, or Docker creates it as root and nothing can be saved:

```sh
install -d -m 700 -o 1000 -g 1000 /opt/life-hub/books
```

They are not in the backup of the database. Keep the original files somewhere else.

## E-reader

An e-reader with CrossPoint cannot join Tailscale, so it talks to the server over the home Wi-Fi, without encryption. Its password opens only the catalog, the files of the books and the reading positions.

1. Reserve the address of the server in the router, so it never changes.
2. Put that address in `LIFEHUB_READER_URL`, in `.env`.
3. Add the second site of `Caddyfile.example` to the Caddyfile and reload Caddy.
4. Open the port only to the home network, with the name of the network card and the range of your network:

   ```sh
   ufw allow in on wlan0 from 192.168.0.0/24 to any port 8446 proto tcp
   ```

Then connect it in the app, in Livros > Leitor.

## Backup

`backup.sh` runs as root every hour and keeps one encrypted copy per day in `/var/backups/life-hub`, the last 30. When `LIFEHUB_BACKUP_TO` is set it also sends each copy to that computer through Taildrop, waiting for it to be on. The phone gets one alert a day while a copy fails or stays unsent for more than 3 days.

Only who holds the private key can open a copy:

```sh
age -d -i private-key.txt life-hub-2026-12-27.dump.age > life-hub.dump
docker compose exec -T postgres pg_restore -U lifehub -d lifehub --clean --if-exists < life-hub.dump
```

After a restore the phone notices that the server went back in time and sends everything again.
