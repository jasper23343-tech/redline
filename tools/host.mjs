import {createServer} from 'node:http';
import {resolve,sep,extname} from 'node:path';
import {createReadStream,stat} from 'node:fs';
import {careerRoom} from './career-room.mjs';
const base=resolve('dist');
const types={'.js':'application/javascript','.wasm':'application/wasm','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const httpServer=createServer((req,res)=>{
  const reject=()=>{res.writeHead(404);res.end()};
  let path;
  try{path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return reject()}
  if(!['GET','HEAD'].includes(req.method)||/[\\:\0]/.test(path))return reject();
  const file=resolve(base,'.'+(path==='/'?'/index.html':path));
  if(!file.startsWith(base+sep))return reject();
  stat(file,(err,s)=>{
    if(err||!s.isFile())return reject();
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':s.size,'Cache-Control':'no-cache'});
    if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  });
});
httpServer.on('connection',socket=>{
  if(!/^(127\.|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(socket.remoteAddress))socket.destroy();
});
careerRoom({httpServer});
const port=process.argv.includes('--local')?5192:5193;
httpServer.listen(port,process.argv.includes('--local')?'127.0.0.1':'0.0.0.0',()=>console.log('Apex Circuit ready on port '+port));
