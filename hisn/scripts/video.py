"""Recitation video: the post image with each phrase shaded as the reciter reads it.

Usage: python video.py <dua_id> <audio file> <segments.json> <out.mp4>
segments.json: [{"start": s, "end": s, "words": [i, ...]}, ...] (Arabic word indexes)
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import post

FPS, FADE = 30, 0.25


def main(dua_id, audio, seg_file, out, credit="Recited by Shaykh Muḥammad Saʿīd Raslān"):
    d = next(x for x in json.loads(post.DUAS.read_text(encoding="utf-8")) if x["id"] == int(dua_id))
    segs = json.loads(Path(seg_file).read_text())
    tmp = Path(out).with_suffix("")
    tmp.mkdir(exist_ok=True)
    states = []
    for i, sg in enumerate([None] + segs):
        p = tmp / f"s{i}.png"
        post.build_serene_pro(d, p, highlight=set(sg["words"]) if sg else None, credit=credit)
        states.append(np.asarray(Image.open(p).convert("RGB"), dtype=np.float32))
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                         "-of", "csv=p=0", audio]).decode()) + 0.6

    def state_at(t):  # which phrase is active (hold the last one through short pauses)
        cur = 0
        for i, sg in enumerate(segs, 1):
            if t >= sg["start"] - 0.08:
                cur = i
        if segs and t > segs[-1]["end"] + 0.6:
            cur = 0
        return cur

    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "1080x1350", "-r", str(FPS), "-i", "-", "-i", audio,
                           "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium",
                           "-c:a", "aac", "-b:a", "192k", "-af", "apad", "-shortest", "-movflags", "+faststart", out],
                          stdin=subprocess.PIPE)
    prev, since, frame_prev = 0, -10.0, states[0]
    for n in range(int(dur * FPS)):
        t = n / FPS
        s = state_at(t)
        if s != prev:
            frame_prev, prev, since = cur_frame, s, t
        a = min(1.0, (t - since) / FADE)
        cur_frame = frame_prev * (1 - a) + states[s] * a
        f = cur_frame
        # fade in from / out to white
        edge = min(1.0, t / 0.6, (dur - t) / 0.6)
        f = f * edge + 255 * (1 - edge)
        ff.stdin.write(f.clip(0, 255).astype(np.uint8).tobytes())
    ff.stdin.close()
    ff.wait()
    print(out)


if __name__ == "__main__":
    main(*sys.argv[1:5])
