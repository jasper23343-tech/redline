exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
edit('car/Input.ts',('steer: [0.285, 0.15]', 'steer: [0.30, 0.15]'),('function isTyping', '''/** Quicker in hairpins, original keyboard timing above 135 km/h. */
export function steeringRamp(back: boolean, speed: number) {
  const blend = Math.min(1, Math.max(0, (Math.abs(speed)-20)/17.5));
  return back ? RAMP.steer[1] + .01*blend : RAMP.steer[0] + .04*blend;
}

function isTyping'''),('poll(dt: number): DriverInput','poll(dt: number, speed = 0): DriverInput'),('const st = back ? RAMP.steer[1] : RAMP.steer[0];','const st = steeringRamp(back,speed);'))
edit('car/Vehicle.ts',('const STEER_GAMMA = 1.39;', 'const STEER_GAMMA = 1.5;'))
edit('main.ts',('pits.filter(session.filter(input.poll(dt)))','pits.filter(session.filter(input.poll(dt,car.telemetry.speed)))'))
edit('car/sim-test.mjs',("import { RAMP }", "import { RAMP, steeringRamp }"),('function ramp(state, target, dt)', 'function ramp(state, target, dt, speed)'),('const st = back ? RAMP.steer[1] : RAMP.steer[0];','const st = steeringRamp(back,speed);'),('ramp(kb, i, DT);','ramp(kb, i, DT, v.telemetry.speed);'))
edit('ui/front.css',('.hangar .turntable span{font-weight:', '.hangar .turntable span{position:absolute;top:5vh;right:4vw;font-weight:'))
edit('ui/front.ts',("!target?'Garage':target.mode", "!target?'Setup':target.mode"))
