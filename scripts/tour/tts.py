"""Generate narration clips with edge-tts (Microsoft neural voices).
Usage: python scripts/tour/tts.py <out_dir> [narration file, default narration.json]
Writes <key>.mp3 per line plus durations.json ({key: seconds}).
Only the narration text in narration.json is sent to the speech service.
"""
import asyncio, json, os, sys
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]
cfg = json.load(open(os.path.join(HERE, sys.argv[2] if len(sys.argv) > 2 else 'narration.json'), encoding='utf-8'))
os.makedirs(out, exist_ok=True)


async def one(key, text):
    comm = edge_tts.Communicate(text, cfg['voice'], rate=cfg['rate'], boundary='WordBoundary')
    end = 0
    with open(os.path.join(out, f'{key}.mp3'), 'wb') as f:
        async for chunk in comm.stream():
            if chunk['type'] == 'audio':
                f.write(chunk['data'])
            elif chunk['type'] == 'WordBoundary':
                end = max(end, (chunk['offset'] + chunk['duration']) / 1e7)
    size = os.path.getsize(os.path.join(out, f'{key}.mp3'))
    return key, max(end, size * 8 / 48000)  # 48 kbps mono mp3


async def main():
    res = {}
    for k, t in cfg['lines'].items():
        key, d = await one(k, t)
        res[key] = round(d, 2)
        print(key, res[key])
    json.dump(res, open(os.path.join(out, 'durations.json'), 'w'), indent=1)

asyncio.run(main())
