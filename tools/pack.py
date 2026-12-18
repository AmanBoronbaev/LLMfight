"""Create a self-contained KANAT HTML file. Usage: python3 tools/pack.py output.html"""
from pathlib import Path
from base64 import b64encode
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
output = Path(sys.argv[1]) if len(sys.argv)>1 else ROOT / 'KANAT.html'

def data(name, mime):
    return 'data:' + mime + ';base64,' + b64encode((ROOT / 'assets' / name).read_bytes()).decode('ascii')

def source(path):
    return (ROOT / path).read_text(encoding='utf-8')

images = {key:data(key+'.jpg','image/jpeg') for key in ['kanat','evening','layers','platform','valley','flight']}
html = re.sub(r'<link rel="preload" [^>]+>', '', source('index.html'))
css = source('style.css').replace('assets/Onest.ttf',data('Onest.ttf','font/ttf'))
css = css.replace('url(assets/kanat.jpg)', 'none')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>'+css+'</style>')
html = html.replace('./assets/sign.svg',data('sign.svg','image/svg+xml'))
html = html.replace('href="research/index.html"', 'href="https://amanboronbaev.github.io/LLMfight/research/"')

html = html.replace('href="media/KANAT.mp4"', 'href="https://amanboronbaev.github.io/LLMfight/media/KANAT.mp4"')

def inline(m):
    src = source(m[1])
    if m[1]=='src/app.js':
        src = re.sub(r'function poster\(\)\{[^\n]+', """const photos="""+json.dumps(images)+""";
function poster(){$('poster').style.backgroundImage='url("'+photos[album[frameNo]]+'")'}""",src)
    return '<script>\n'+src.replace('</script',r'<\/script')+'\n</script>'

html = re.sub(r'<script defer src="([^"]+)"></script>',inline,html)
notices = '\n'.join(source(p) for p in ['LICENSE','assets/LICENSE-Three.txt','assets/OFL-Onest.txt'])
html = html.replace('</body>', '<!--\n'+notices.replace('-->','-- >')+'\n-->\n</body>')
output.write_text(html,encoding='utf-8')
print(output,output.stat().st_size,'bytes')
