import fcntl,os,socket,struct,sys
with open('/proc/net/dev') as f: assert [x.split(':')[0].strip() for x in f.readlines()[2:]]==['lo']
with open('/proc/net/route') as f: assert not [x for x in f.read().splitlines() if x.strip() and not x.startswith('Iface')]
fmt='16sH22x'
with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
 n,flags=struct.unpack(fmt,fcntl.ioctl(s,0x8913,struct.pack(fmt,b'lo',0)))
 fcntl.ioctl(s,0x8914,struct.pack(fmt,n,flags|1))
with socket.socket() as s:
 s.bind(('127.0.0.1',0))
print('qa_network=loopback-only; ipv4_routes=0; bind_check=ok',flush=True)
os.execvp('unshare',['unshare','--user','--map-user=1000','--map-group=1000',*sys.argv[1:]])
