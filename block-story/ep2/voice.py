"""Generate narration lines with ElevenLabs (proxy adds the key) + word timings via speech-to-text.
Usage: python3 voice.py [ID ...]   (no ids = all missing lines)"""
import json, os, subprocess, sys
EN = "--en" in sys.argv
if EN:
    from script_en import LINES, VOICE, MODEL, LANG
else:
    from script import LINES, VOICE, MODEL; LANG = "tha"
HERE = os.path.dirname(os.path.abspath(__file__)); VO = os.path.join(HERE, "vo_en" if EN else "vo"); os.makedirs(VO, exist_ok=True)
API = "https://api.elevenlabs.io/v1"

def tts(lid, text):
    mp3 = os.path.join(VO, lid + ".mp3")
    body = json.dumps({"text": text, "model_id": MODEL, "voice_settings": {"stability": 0.5}})
    subprocess.run(["curl", "-sf", "-o", mp3, "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json",
                    "-X", "POST", f"{API}/text-to-speech/{VOICE}?output_format=mp3_44100_128", "-d", body], check=True)
    out = subprocess.run(["curl", "-sf", "-H", "xi-api-key: dummy", "-F", "model_id=scribe_v1", "-F", f"language_code={LANG}", "-F", "timestamps_granularity=word",
                          "-F", f"file=@{mp3}", f"{API}/speech-to-text"], capture_output=True, check=True).stdout
    d = json.loads(out)
    words = [dict(w=w["text"], s=w["start"], e=w["end"]) for w in d["words"] if w["type"] == "word"]
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3],
                               capture_output=True, text=True).stdout)
    json.dump(dict(id=lid, text=text, stt=d["text"], words=words, dur=dur), open(os.path.join(VO, lid + ".json"), "w"),
              ensure_ascii=False, indent=1)
    print(lid, f"{dur:.2f}s", d["text"])

want = set(a for a in sys.argv[1:] if not a.startswith("--"))
for lid, text in LINES:
    if (want and lid in want) or (not want and not os.path.exists(os.path.join(VO, lid + ".json"))):
        tts(lid, text)
