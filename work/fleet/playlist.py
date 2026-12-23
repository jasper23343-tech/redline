from pathlib import Path
p=Path('src/club/Club.ts')
s=p.read_text(encoding='utf8')
s=s.replace('      <button data-c="music">','''      <button data-c="spotify" title="Open Salon Jazz House in Spotify and mute Dusk FM">Salon Jazz House ↗</button>
      <button data-c="music">''')
s=s.replace("    on('social',", """    on('spotify',()=>{
      if(this.sound)this.toggle();
      window.open('https://open.spotify.com/playlist/6z1x7JqtqoLmdgjXKng6aJ','_blank','noopener,noreferrer');
    });
    on('social',""").replace("♫   Music off","♫   Dusk FM off")
p.write_text(s,encoding='utf8')
p=Path('src/club/club.css')
s=p.read_text(encoding='utf8')+'''
.club [data-c=spotify]{color:#ffe2ab;border-color:#d6ab6f80;background:#152720ee}
.club [data-c=spotify]:hover{background:#ffe2ab;color:#14251e}
@media(max-width:700px){.club-top{flex-wrap:wrap;justify-content:flex-end}.club-top>div{flex:1 0 100%}}
'''
p.write_text(s,encoding='utf8')
