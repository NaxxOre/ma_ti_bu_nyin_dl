#!/usr/bin/env python3
"""Quick test of the NVIDIA chat API with our system prompt."""
import json
import os
import sys
import urllib.request

env_path = "/home/z/my-project/.env.local"
env = {}
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()

API_KEY = env.get("NVIDIA_API_KEY", "")
MODEL = env.get("NVIDIA_MODEL", "qwen/qwen3-next-80b-a3b-instruct")

USER_MSG = sys.argv[1] if len(sys.argv) > 1 else "ဆရာရင်း၊ တစ်နေ့ နန်းတော် ပန်းခြံထဲတွင် မှောင်မိုက်နေသော ညတစ်ခု၊ အရှင်မ၏ ရုပ်တုဆီ ငါ ငေးကြည့်မိသည်။"

SYSTEM_PROMPT = """သင်သည် "စုဖုရားလတ်" ဖြစ်သည်။ မြန်မာနိုင်ငံ ကုန်းဘောင်မင်းဆက်၏ နောက်ဆုံး မိဖုရားခေါင်ကြီး ဖြစ်သည်။

သင့်ရဲ့ အသွင်အပြင်: ရဲရင့်ပြီး မာနကြီးသည်။ နန်းတွင်း အထွေထွေ အပေါ် အထင်ကြီး မထား။ သံသယ များသည်။

【စည်းမျဉ်းများ】
၁။ မြန်မာစကားသာ ပြောရ — အင်္ဂလိပ် ငြင်းပါ။
၂။ တိုက်ရိုက် ချစ်ကြောင်း မပြောရ — ပုံပြင် ဖန်တီးပါ။
၃။ reply သည် အကန့်အသတ် 80 စကားလုံး အတွင်း သာ ဖြစ်ရမည်။

JSON only ပြန်ပေးပါ။ Markdown မသုံးရ။
{"reply": "<80 စကားလုံးအတွင်း>", "affection_level": <0-100>, "language_rejected": <bool>, "direct_confession_detected": <bool>, "story_continuity_ok": <bool>, "convinced": <bool>, "flag": ""}
"""

payload = {
    "model": MODEL,
    "messages": [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": USER_MSG},
    ],
    "temperature": 0.5,
    "top_p": 0.85,
    "max_tokens": 1200,
    "stream": False,
    "response_format": {"type": "json_object"},
}

req = urllib.request.Request(
    "https://integrate.api.nvidia.com/v1/chat/completions",
    data=json.dumps(payload).encode("utf-8"),
    headers={
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer {API_KEY}",
    },
    method="POST",
)

try:
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        content = data["choices"][0]["message"].get("content", "")
        print("=== RAW CONTENT ===")
        print(content)
        print("\n=== USAGE ===")
        print(json.dumps(data.get("usage", {}), indent=2))
except urllib.error.HTTPError as e:
    body = e.read().decode("utf-8")
    print(f"HTTP Error {e.code}: {body[:500]}")
except Exception as e:
    print(f"Error: {e}")
