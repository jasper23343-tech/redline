// Bake only the views needed by the career scenery. Existing GT3 impostors.
import sharp from 'sharp'
sharp.concurrency(1)
const tiles=[]
for (const [i,name,x,y,w] of [[0,'broadleaf',0,0,1024],[1,'broadleaf',3,0,1024],[2,'fir',1,0,520],[3,'fir',3,1,520]]) {
 const input=await sharp('public/assets/impostors/'+name+'_albedo.webp').extract({left:x*w,top:y*1024,width:w,height:1024}).resize(512,512,{fit:'fill'}).png().toBuffer()
 tiles.push({input,left:i*512,top:0})
}
await sharp({create:{width:2048,height:512,channels:4,background:'#00000000'}}).composite(tiles).webp({quality:88}).toFile('public/career/grove.webp')
for(const [map,key] of [['diff','surface'],['nor_gl','normal']])
 await sharp('public/assets/ph/asphalt_track/asphalt_track_'+map+'_2k.webp').resize(1024).webp({quality:89}).toFile('public/career/'+key+'.webp')

