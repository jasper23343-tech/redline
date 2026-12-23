import os, subprocess
def decompress(data):
    return subprocess.run(['node', '-e', "const c=[];process.stdin.on('data',d=>c.push(d)).on('end',()=>process.stdout.write(require('zlib').brotliDecompressSync(Buffer.concat(c))))"], input=data, stdout=subprocess.PIPE, check=True).stdout
