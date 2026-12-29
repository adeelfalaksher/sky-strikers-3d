"""Edit recorded Chromium sessions into a captioned, sub-three-minute demo.
The game footage and scores are captured via normal UI input, never manufactured.
"""
import json, os, subprocess, textwrap
from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont
root=Path('qa-output/media')
gallery=root/'gallery'
out=root/'presentation';out.mkdir(exist_ok=True)
m=json.loads((root/'timeline.json').read_text())['marks']
font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def run(args): subprocess.run([str(x) for x in args],check=True,stdout=subprocess.DEVNULL)
def probe(p):
 return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(p)]).strip())
# Each segment combines genuine footage or a genuine captured screen and explanatory narration.
# Video start offsets are logged at the moment each screen appears.
segments=[
 ('A booth game in seconds','One minute. Two hovercraft. One goal: outscore your rival.','Sky Strikers is a three dimensional bumper sports game for a busy Cloud Nine convention booth. Choose a mode and start playing, without an account.','player.webm',max(0,m['title']-.3),9,'01-title.jpg'),
 ('Drive, boost, score','Mouse or keyboard steering. Boost recharge stays visible.','Move the blue striker with the mouse or keyboard, and press space to dash. Launch the ball into the opposite gate. The recharge bar tells you when your next boost is ready.','player.webm',m['solo']+.4,13,'03-solo.jpg'),
]
if 'goal' in m:
 segments.append(('Real rigid-body goals','Ordinary goals earn one point. Banked or golden goals earn two.','The ball, walls, hovercraft and bumpers use Cannon rigid body physics. Goals score when the ball crosses the open goal line. Bank shots and golden goals are worth two points.','player.webm',max(m['solo'],m['goal']-3),12,'04-goal.jpg'))
segments.extend([
 ('Overdrive: the final 15 seconds','A daily seeded modifier changes the endgame.','In the closing fifteen seconds, Overdrive changes the arena: golden multiball, extra pinball bumpers, or turbo boost. The weights use a documented, anonymous Cloud Nine recovery statistic, not a prediction of a player’s performance.','player.webm',max(m['solo'],m['overdrive']-2),15,'05-overdrive.jpg'),
 ('A crowd screen, not another login','Live scoreboard in a separate tab. Same browser, no backend.','The overhead crowd television mirrors the live match through a browser broadcast channel. The daily board separates match length, solo difficulty and duel mode, so fans compete on comparable terms.','tv.webm',max(0,m.get('tvLive',0)),12,'06-live-tv.jpg'),
 ('The result is earned, not staged','Actual match result, initials, and downloadable MVP image.','At the final whistle, the podium summarizes goals, bank shots and maximum arcade speed. Enter your initials, save the score locally, and download your MVP picture.','player.webm',max(0,m['result']-.4),12,'07-podium.jpg'),
 ('Two fans, one keyboard','Blue: W A S D + Space. Orange: arrows + Enter.','Two players can use one keyboard or compatible controllers. The same fair physics power both sides, and the scoreboard remains synchronized.','player.webm',m['duel'],10,'10-duel.jpg'),
 ('Built for event staff','Pause for staff controls; export actual starts and completed matches.','Event staff can choose forty five, sixty or ninety seconds, select bot difficulty, reduce camera motion and export the session and score logs. These count plays, not unique attendees.','player.webm',m['finalStaff'],12,'11-booth-analytics.jpg'),
 ('The technology and workflow','Three.js + Cannon-es + TypeScript. WebStorm and Junie review.','A real authenticated Junie audit identified missing bumper contact coverage and redundant rendering calls. The review led to a physics regression test and batched meshes. The public repository contains the reproducible tests, run configurations, and workflow story.','player.webm',m['title'],15,'01-title.jpg'),
 ('Play the verified build','adeelfalaksher.github.io/sky-strikers-3d','Sky Strikers is free to play, with a downloadable web build and an original stadium. The source and the documented data methodology are public. Play a match and challenge a friend.','player.webm',m['title'],10,'01-title.jpg'),
])
# Use a local neural voice if available; no external music. Captions carry all critical information.
voice_model=Path('en_US-ryan-medium.onnx')
parts=[]
for i,(title,caption,narration,video,offset,minimum,still) in enumerate(segments):
 base=root/f'part{i:02}';wav=base.with_suffix('.wav')
 if voice_model.exists():
  try:
   subprocess.run(['python','-m','piper','-m',str(voice_model),'-f',str(wav)],input=narration.encode(),check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  except Exception: pass
 if not wav.exists():
  t=base.with_suffix('.txt');t.write_text(narration,encoding='utf-8')
  run(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','lavfi','-i',f'flite=textfile={t}:voice=awb',wav])
 dur=max(minimum,probe(wav)+.9)
 # A concise narrated title bar based on the game's own design system.
 # Compose a graphic footer rather than covering the game HUD.
 footer=Image.new('RGB',(1920,1080),'#e8f4fb');draw=ImageDraw.Draw(footer)
 draw.rectangle((0,900,1920,1080),fill='#fffaf0')
 draw.rectangle((0,900,18,1080),fill='#009fe3')
 draw.rectangle((1902,900,1920,1080),fill='#ff6b2c')
 draw.text((55,919),title,font=ImageFont.truetype(font,47),fill='#174b6a')
 draw.text((56,982),caption,font=ImageFont.truetype(regular,32),fill='#355970')
 card=base.with_suffix('.png');footer.save(card)
 video_path=root/video
 available=probe(video_path) if video_path.exists() else 0
 # Fallback to the authentic screenshot only if the logged clip is not available.
 if available>offset+.5 and i<len(segments)-2:
  args=['-ss',str(offset),'-i',video_path,'-loop','1','-i',card,'-i',wav]
  filt=f'[0:v]fps=30,scale=1600:900:force_original_aspect_ratio=decrease,pad=1600:900:(ow-iw)/2:(oh-ih)/2,tpad=stop_mode=clone:stop_duration={dur}[game];[1:v][game]overlay=160:0:shortest=1[v]'
 else:
  args=['-loop','1','-i',gallery/still,'-loop','1','-i',card,'-i',wav]
  filt='[0:v]fps=30,scale=1600:900:force_original_aspect_ratio=decrease,pad=1600:900:(ow-iw)/2:(oh-ih)/2[game];[1:v][game]overlay=160:0:shortest=1[v]'
 mp4=base.with_suffix('.mp4')
 run(['ffmpeg','-y','-hide_banner','-loglevel','error',*args,'-filter_complex_threads','1','-filter_complex',filt,'-map','[v]','-map','2:a','-t',f'{dur:.3f}','-af','apad','-r','30','-c:v','libx264','-threads','2','-preset','fast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-ac','2','-b:a','128k',mp4])
 parts.append(mp4.resolve())
concat=root/'concat.txt';concat.write_text('\n'.join(f"file '{p}'" for p in parts))
demo=out/'Sky_Strikers_3D_Demo_1080p.mp4'
run(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',concat,'-c','copy','-movflags','+faststart',demo])
duration=probe(demo)
assert 0<duration<=180, f'Video duration {duration} exceeds rules'
# Native 3:2 thumbnail using the real title capture, no fictional imagery.
im=Image.open(gallery/'01-title.jpg').convert('RGB')
cover=Image.new('RGB',(1200,800),'#d9edfa');im=ImageOps.contain(im,(1200,675));cover.paste(im,((1200-im.width)//2,0));d=ImageDraw.Draw(cover)
d.rectangle((0,675,1200,800),fill='#fffaf0');d.rectangle((0,675,12,800),fill='#009fe3');d.rectangle((1188,675,1200,800),fill='#ff6b2c')
d.text((42,693),'THE 60-SECOND BOOTH BRAWL',font=ImageFont.truetype(font,37),fill='#174b6a')
d.text((44,748),'SOLO  /  LOCAL DUEL  /  LIVE CROWD TV',font=ImageFont.truetype(regular,26),fill='#355970')
cover.save(out/'Sky_Strikers_Thumbnail_3x2.jpg',quality=92)
cover.resize((450,300)).save(out/'thumbnail-upload.jpg',quality=76,optimize=True)
for p in gallery.iterdir():
 (out/p.name).write_bytes(p.read_bytes())
(out/'capture-timeline.json').write_text((root/'timeline.json').read_text())
(out/'booth-example-sessions.csv').write_bytes((root/'sessions.csv').read_bytes())
(out/'video-notes.txt').write_text(f'Duration: {duration:.2f} seconds.\nReal browser footage with automated keyboard input. Narration generated locally; no copyrighted music.\n')
print(f'DEMO_DURATION={duration:.2f}')
print(f'MEDIA_COUNT={len(list(out.glob("*.jpg")))}')
