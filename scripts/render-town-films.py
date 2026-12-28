"""Rebuild the two captioned town stories from their production illustrations."""
import json, subprocess as sp, tempfile
from pathlib import Path
base=Path(__file__).resolve().parents[1]
stages=base/'assets/stages'
films=base/'assets/concepts'
voices=json.loads((base/'src/voice-lines.js').read_text().split(' = ',1)[1].strip().rstrip(';'))
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def render(*args):
 sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
def shot(scene,w=1280):
 art,row,col=scene
 return stages/f'town-{art}.webp',f'crop=756:332:{col*768+6}:{row*341+4},scale={w}:560:flags=lanczos'
stories={
 'design':[
  ('학교 앞  ·  햇볕이 따가워요',('heat',0,0)),
  ('주택가  ·  빗물을 모으는 정원',('rain',0,1)),
  ('학교 앞  ·  나무 그늘이 생겼어요',('heat',0,1))],
 'test':[
  ('폭염  ·  그늘이 없는 정류장',('heat',1,0)),
  ('폭염  ·  지붕을 세운 정류장',('heat',1,1)),
  ('같은 폭염  ·  바꾸기 전과 후',('heat',1,0),('heat',1,1))]}
for name,scenes in stories.items():
 with tempfile.TemporaryDirectory() as tmp:
  d=Path(tmp)
  for i,(heading,*pics) in enumerate(scenes):
   txt=voices[f'concept-{name}-{i+1}']['text']
   args=[];filters=[]
   for j,pic in enumerate(pics):
    path,f=shot(pic)
    args+=['-i',path]
    filters.append(f'[{j}:v]{f}'+(',crop=640:560:260:0' if len(pics)>1 else '')+f'[p{j}]')
   draws=','.join(f"drawtext=fontfile={font}:text='{t}':fontsize={size}:fontcolor={color}:x=(w-tw)/2:y={y}" for t,size,color,y in [(heading,32,'0xffde83',581),(txt,44,'white',640)])
   filters.append(('[p0][p1]hstack=inputs=2,' if len(pics)>1 else '[p0]')+f'pad=1280:720:0:0:0x103d40,{draws},setsar=1,format=yuv420p')
   render(*args,'-filter_complex',';'.join(filters),'-frames:v','1',d/f'{i}.png')
  render('-i',d/'1.png','-quality','85',films/f'{name}.webp')
  render('-framerate','1/5','-i',d/'%d.png','-vf','fps=20,format=yuv420p','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','24','-movflags','+faststart',films/f'{name}.mp4',
   '-vf','fps=20,format=yuv420p','-an','-c:v','libvpx-vp9','-threads','4','-row-mt','1','-deadline','good','-cpu-used','4','-crf','36','-b:v','0',films/f'{name}.webm')
