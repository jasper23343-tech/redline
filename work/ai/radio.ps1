Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice("Microsoft Mark")
$s.Rate=1
$lines=@{
grid="Radio check. Five lights. Watch the launch."
green="Go, go, go!"
yellow="Yellow flag. Caution ahead."
clear="Track clear. Back to racing."
limits="Track limits. Three second penalty."
heavy="Heavy contact. That's a five second penalty."
reset="Five seconds for the reset."
rejoin="Watch the traffic on rejoin."
behind="Car close behind. Check your mirrors."
ahead="You're within a second. Look for the pass."
tow="You're in the tow. Stay tucked in."
soft="Box, box. We're going to softs."
medium="Box this lap. We're fitting mediums."
hard="Box this lap. We'll go to the hard tyre."
service="Hold the brakes. Changing tyres."
exit="You're clear. Watch the white line."
last="Final lap. Bring it home."
finish="That's the chequered flag. Nice work."
missed="Missed the mandatory stop. Twenty second penalty."
}
New-Item -ItemType Directory -Force public/radio | Out-Null
foreach($k in $lines.Keys){
$s.SetOutputToWaveFile("$pwd\work\ai\voice.wav")
$s.Speak($lines[$k])
$s.SetOutputToNull()
ffmpeg -loglevel error -y -i work/ai/voice.wav -f lavfi -i "anoisesrc=color=pink:amplitude=0.024:r=24000" -f lavfi -i "sine=f=1450:d=0.068" -filter_complex "[0]highpass=f=380,lowpass=f=3400,acompressor=threshold=0.07:ratio=5:attack=3:release=60:makeup=3,adelay=90[voice];[voice][1][2]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.87" -ar 24000 -ac 1 -b:a 64k "public/radio/$k.mp3"
}
$s.Dispose()
