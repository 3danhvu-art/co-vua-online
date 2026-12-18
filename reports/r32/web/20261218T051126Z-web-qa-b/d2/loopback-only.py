"""Bring up loopback in a new Linux user+network namespace, then run QA as nonroot.
Usage: unshare --user --map-root-user --net python3 loopback-only.py <command> [args ...]
Never use against a shared environment.
"""
import fcntl
import os
import socket
import struct
import sys

if os.getuid() != 0 or len(sys.argv) < 2:
    sys.exit("Run in a fresh mapped user+network namespace and provide a QA command")
fmt = "16sH22x"
with open("/proc/net/dev", encoding="utf-8") as info:
    interfaces = [line.split(":")[0].strip() for line in info.readlines()[2:]]
with open("/proc/net/route", encoding="utf-8") as info:
    routes = info.readlines()[1:]
if interfaces != ["lo"] or routes:
    sys.exit("Refusing to run: network namespace has non-loopback interfaces or routes")
with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
    name, flags = struct.unpack(fmt, fcntl.ioctl(sock, 0x8913, struct.pack(fmt, b"lo", 0)))
    fcntl.ioctl(sock, 0x8914, struct.pack(fmt, name, flags | 1))
with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
    listener.bind(("127.0.0.1", 0))
    listener.listen()
    with socket.create_connection(listener.getsockname(), timeout=1):
        print("qa_network=loopback-only; ipv4_routes=0; self_connect=ok", flush=True)
os.execvp("unshare", ["unshare", "--user", "--map-user=1000", "--map-group=1000", *sys.argv[1:]])
