"""Build the standalone instrument and its identical GitHub Pages copy."""
import base64
from pathlib import Path

root = Path(__file__).resolve().parent
project = root.parent

def read(name):
    return (root / name).read_text(encoding='utf-8')

def font(name):
    return base64.b64encode((root / name).read_bytes()).decode('ascii')

def write_page(dest, html):
    temp = dest.with_suffix('.tmp')
    temp.write_text(html, encoding='utf-8')
    temp.replace(dest)
    print(dest, dest.stat().st_size)

page = read('index.html')
styles = read('style.css') + '\n' + read('tuner.css') + '\n' + read('journey.css')
styles = styles.replace('@SERIF@', font('NotoSerifDisplay-Regular.woff2'))
styles = styles.replace('@SANS@', font('NotoSans-Regular.woff2'))
licenses = (project / 'LICENSE').read_text(encoding='utf-8') + '\n\nFonts\n' + read('OFL.txt')
page = page.replace('/*STYLES*/', styles).replace('<!--LICENSE-->', '<!--\n'+licenses+'\n-->')
files = [
    'audio', 'art', 'plane', 'space', 'time', 'branches', 'fold', 'orbits',
    'flight', 'warp', 'prism', 'cosmos', 'inside', 'waves', 'passage',
    'refraction', 'depth', 'worlds', 'observatory', 'confluence', 'tuner',
    'city', 'score', 'phenomena', 'journey', 'chorus', 'return', 'galleries', 'main',
]
page = page.replace('/*SCRIPTS*/', '\n;\n'.join(read(f+'.js') for f in files))
write_page(project / 'Resonance.html', page)
if (project / 'docs').is_dir():
    write_page(project / 'docs' / 'index.html', page)
