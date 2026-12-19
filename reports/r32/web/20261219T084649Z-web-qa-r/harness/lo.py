import fcntl,socket,struct
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM)
old=fcntl.ioctl(s,0x8913,struct.pack("16sH14x",b"lo",0))
flags=struct.unpack("16sH14x",old)[1]
fcntl.ioctl(s,0x8914,struct.pack("16sH14x",b"lo",flags|1))
assert not open("/proc/net/route").read().splitlines()[1:]
print('isolated loopback OK')
