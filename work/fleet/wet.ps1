Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice("Microsoft Mark")
$s.Rate=1
$lines=@{wet="Box this lap. We recommend wet tyres."}
New-Item -ItemType Directory -Force public/radio | Out-Null
foreach($k in $lines.Keys){
$s.SetOutputToWaveFile("$pwd\work\ai\voice.wav")
$s.Speak($lines[$k])
$s.SetOutputToNull()
ffmpeg -loglevel error -y -i work/ai/voice.wav -f lavfi -i "anoisesrc=color=pink:amplitude=0.024:r=24000" -f lavfi -i "sine=f=1450:d=0.068" -filter_complex "[0]highpass=f=380,lowpass=f=3400,acompressor=threshold=0.07:ratio=5:attack=3:release=60:makeup=3,adelay=90[voice];[voice][1][2]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.87" -ar 24000 -ac 1 -b:a 64k "public/radio/$k.mp3"
}
$s.Dispose()

