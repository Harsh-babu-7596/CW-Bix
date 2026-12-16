#!/data/data/com.termux/files/usr/bin/sh
# Starts the database, the website and the tunnel on an Android phone (Termux). NOT YET TESTED ON A PHONE.
# Install Termux:Boot and copy this file to ~/.termux/boot/ to start everything when the phone boots.
termux-wake-lock
cd "$HOME/computer-world" || exit 1
pgrep -x mariadbd >/dev/null || (mariadbd-safe >/dev/null 2>&1 &)
sleep 8
mkdir -p "$HOME/.computer-world/logs"
# Restart the server if it ever stops.
( while true; do node server/src/index.js >>"$HOME/.computer-world/logs/server.log" 2>&1; sleep 5; done ) &
# Named tunnel (see README). For a quick test link use: cloudflared tunnel --url http://127.0.0.1:3000
( while true; do cloudflared tunnel run computer-world >>"$HOME/.computer-world/logs/tunnel.log" 2>&1; sleep 10; done ) &
