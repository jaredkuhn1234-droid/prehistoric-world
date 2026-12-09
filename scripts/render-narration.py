"""Render the visible tour headings and notes as MP3s using a local Piper voice."""

import argparse
import subprocess
import tempfile
import wave
from html.parser import HTMLParser
from pathlib import Path

from piper import PiperVoice, SynthesisConfig


class TourText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stop_id = None
        self.parts = {}
        self.tag = None
        self.stops = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "article" and "guide-stop" in attrs.get("class", "").split():
            self.stop_id = attrs["id"]
            self.parts = {}
        if self.stop_id and tag in ("h3", "p") and tag not in self.parts:
            self.tag = tag
            self.parts[tag] = []

    def handle_endtag(self, tag):
        if tag == self.tag:
            self.tag = None
        if tag == "article" and self.stop_id:
            self.stops[self.stop_id] = [
                " ".join("".join(self.parts[tag]).split()) for tag in ("h3", "p")
            ]
            self.stop_id = None

    def handle_data(self, data):
        if self.tag:
            self.parts[self.tag].append(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path, help="Piper model with its .onnx.json beside it")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    voice = PiperVoice.load(args.model)
    config = SynthesisConfig(length_scale=1.05)
    output = root / "assets" / "narration"
    output.mkdir(exist_ok=True)

    with tempfile.TemporaryDirectory() as directory:
        wav_path = Path(directory) / "narration.wav"
        for exhibit in ("index.html", "triceratops.html"):
            text = TourText()
            text.feed((root / exhibit).read_text(encoding="utf-8"))
            for stop, (heading, body) in text.stops.items():
                speech = f"{heading.rstrip('.?!')}. {body}"
                speech = speech.replace("AMNH 5027", "A M N H five zero two seven")
                speech = speech.replace("T. rex", "Tee rex").replace("SUE", "Sue")
                with wave.open(str(wav_path), "wb") as handle:
                    voice.synthesize_wav(speech, handle, syn_config=config)
                subprocess.run([
                    "ffmpeg", "-loglevel", "error", "-y", "-i", str(wav_path),
                    "-af", "loudnorm=I=-19:TP=-2:LRA=7", "-ar", "24000", "-ac", "1",
                    "-b:a", "48k", str(output / f"{stop}.mp3"),
                ], check=True)
                print(stop, flush=True)


if __name__ == "__main__":
    main()
