#!/usr/bin/env node
import fs from "fs";

const port = parseInt(process.argv[2] ?? "18249", 10);
const hexPort = port.toString(16).padStart(4, "0").toUpperCase();

function killPort(file) {
  try {
    const lines = fs.readFileSync(file, "utf8").split("\n").slice(1);
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (!parts[1]) continue;
      const localPort = parts[1].split(":")[1];
      if (localPort !== hexPort) continue;
      const inode = parts[9];
      if (!inode) continue;
      const pids = fs.readdirSync("/proc").filter((d) => /^\d+$/.test(d));
      for (const pid of pids) {
        try {
          const fds = fs.readdirSync(`/proc/${pid}/fd`);
          for (const fd of fds) {
            try {
              const link = fs.readlinkSync(`/proc/${pid}/fd/${fd}`);
              if (link.includes(`socket:[${inode}]`)) {
                process.kill(parseInt(pid), "SIGKILL");
              }
            } catch {}
          }
        } catch {}
      }
    }
  } catch {}
}

killPort("/proc/net/tcp");
killPort("/proc/net/tcp6");
