'use strict';
// Redline road speeds (m/s). The same gearbox drives acceleration, the
// dashboard and both banks of the engine sound.
const ratios=[17.4,27.8,39.6,51,61.4,85];
const topSpeed=68, turboSpeed=84, maxKmh=310;
let gearIndex=0, shiftTime=0, rpm=850, load=0, deceleration=0;
let boost=0, flameTime=0, flameStrength=0, onThrottle=false, wasBoosting=false;
function resetEngine() {
  gearIndex=shiftTime=boost=flameTime=flameStrength=load=deceleration=0;
  rpm=850;
  onThrottle=wasBoosting=false
}

function backfire(strength) {
  flameTime=.245;
  flameStrength=strength;
  if (!audio || !sound || mode || walker) return;
  const t=audio.currentTime, pop=motor.pop;
  pop.cancelScheduledValues(t);
  for (const delay of [0,.084]) {
    pop.setValueAtTime(strength*(delay ? .38 : .95),t+delay);
    pop.exponentialRampToValueAtTime(.0001,t+delay+.077)
  }
}

function downshift() {
  if (gearIndex===0 || speed<=0) return;
  if (speed>ratios[gearIndex-1]*.96) return teleportNotice('RPM too high to downshift');
  gearIndex--;
  shiftTime=.135;
  backfire(1);
  invalidate()
}
function gearLabel() {
  return abs(speed)<.14 ? 'N' : speed<0 ? 'R' : 'D'+(gearIndex+1)
}

function powertrain(dt,grade,gas,brake,hand,turbo=false) {
  const start=speed, v=abs(speed);
  const accelerating=!!(gas && !brake && !hand && speed>=0);
  const charging=turbo && accelerating;
  flameTime=max(0,flameTime-dt);
  if (start>6 && (onThrottle && !accelerating && rpm>3900 || wasBoosting && !charging && boost>.45))
    backfire(.7+.3*boost);
  onThrottle=accelerating;
  wasBoosting=charging;
  boost=charging ? min(1,boost+dt*2.35) : max(0,boost-dt*3.8);
  if (v<.05) {
    gearIndex=0;
    shiftTime=0
  }
  shiftTime=max(0,shiftTime-dt);
  const previous=gearIndex;
  while (gearIndex<ratios.length-1 && speed>ratios[gearIndex]*.963) gearIndex++;
  while (gearIndex>0 && speed<ratios[gearIndex-1]*.78) gearIndex--;
  if (previous!==gearIndex) {
    shiftTime=.135;
    if (start>5 && (previous>gearIndex || boost>.55)) backfire(previous>gearIndex ? 1 : .73)
  }
  const torque=shiftTime>0 ? .27 : 1;
  const pushing=!hand && ((gas && !brake && speed>=0) || (brake && !gas && speed<=0));
  load=pushing ? torque : 0;
  const roll=gas || brake ? .23 : 1.05;
  const drag=roll+.00096*v*v;
  const gravity=9.81*grade/Math.sqrt(1+grade*grade);
  if (v>.12 || gas || brake) speed-=gravity*dt;
  if (hand || gas && brake) {
    speed=Math.sign(speed)*max(0,abs(speed)-18*dt)
  } else if (gas && start<0 || brake && start>0) {
    speed=Math.sign(start)*max(0,abs(speed)-14.6*dt)
  } else if (gas) {
    // Traction limits the launch. At road speed the available wheel
    // power and aerodynamic drag progressively limit acceleration.
    const power=charging ? boost : 0;
    speed+=torque*min(8.35+power*5.25,(343+power*450)/max(1,v))*dt
  } else if (brake) speed-=5.4*dt;
  speed=Math.sign(speed)*max(0,abs(speed)-drag*dt);
  // Bleed off extra speed progressively when Shift is released.
  const limit=charging ? turboSpeed : max(topSpeed,start-2.8*dt);
  speed=min(limit,max(-11,speed));
  deceleration=(start-speed)/dt;
  const revs=v/(start<0 ? 13 : ratios[gearIndex])*7350;
  rpm=min(7550,max(850+load*min(1540,v*500),revs))
}

// Build the graph only on the first sound gesture. PeriodicWave supplies
// band-limited harmonics, with six exhaust pulses per two crank revolutions.
// AudioParam smoothing keeps the pitch continuous even at low frame rates.
let audio, motor, sound=false;
function engineAudio(ctx) {
  const output=ctx.createGain();
  output.gain.value=0;
  output.connect(ctx.destination);
  function voice(harmonics,type,cutoff) {
    const oscillator=ctx.createOscillator(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    const real=new Float32Array(harmonics.length), imag=Float32Array.from(harmonics);
    oscillator.setPeriodicWave(ctx.createPeriodicWave(real,imag));
    filter.type=type;
    filter.frequency.value=cutoff;
    filter.Q.value=.72;
    gain.gain.value=0;
    oscillator.connect(filter).connect(gain).connect(output);
    oscillator.start();
    return {oscillator,filter,gain:gain.gain}
  }
  const exhaust=voice([0,.034,.18,.46,.085,.24,1,.13,.09,.19,.09,.1,.51,.06,.04,.16,.04,.05,.22,.02,.02,.08,.04,.04,.14],'lowpass',700);
  const intake=voice([0,0,.03,.15,.1,.12,.43,.06,0,.11,.08,.07,.63,0,.04,.03,.14,.08,.54,.06,0,.09,0,0,.23,0,0,.08,0,0,.12],'bandpass',980);
  // Filtered tyre and wind noise also carries a short pressure release
  // during a gear change. A single reusable mono buffer feeds both paths.
  const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const data=buffer.getChannelData(0);
  for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  const noise=ctx.createBufferSource();
  noise.buffer=buffer;
  noise.loop=true;
  const wind=ctx.createBiquadFilter(), road=ctx.createGain();
  wind.type='lowpass';
  wind.Q.value=.5;
  road.gain.value=0;
  noise.connect(wind).connect(road).connect(output);
  const turbo=voice([0,1,.22,.07],'bandpass',1800);
  const crack=ctx.createBiquadFilter(), pop=ctx.createGain();
  crack.type='lowpass';
  crack.frequency.value=1350;
  crack.Q.value=1.6;
  pop.gain.value=0;
  noise.connect(crack).connect(pop).connect(output);
  noise.start();
  return {output:output.gain,exhaust,intake,wind,road:road.gain,turbo,pop:pop.gain}
}

function updateSound() {
  if (!audio) return;
  const active=sound && !walker && !mode && !document.hidden;
  const t=audio.currentTime;
  if (motor.active!==active) {
    motor.active=active;
    motor.output.setTargetAtTime(active ? .53 : 0,t,.025);
    clearTimeout(motor.sleep);
    if (active) audio.resume();
    // Under load the audio clock can lag the 250 ms timer; finish the fade
    // explicitly so the gain never freezes part-way when the context sleeps.
    else motor.sleep=setTimeout(()=>{
      motor.output.cancelScheduledValues(0);
      motor.output.value=0;
      audio.suspend()
    },250)
  }
  if (!active) return;
  const ramp=(param,value,time=.045)=>param.setTargetAtTime(value,t,time);
  const {exhaust,intake,wind,road,turbo}=motor;
  const v=abs(speed)/turboSpeed, rev=rpm/7500;
  const cabin=!flat && view===2;
  const pitch=rpm/120;
  ramp(exhaust.oscillator.frequency,pitch,.052);
  ramp(intake.oscillator.frequency,pitch*1.003,.049);
  ramp(exhaust.filter.frequency,(cabin ? 370 : 510)+rev*890+load*525);
  ramp(intake.filter.frequency,520+rev*1280);
  ramp(exhaust.gain,.19+rev*.1+load*.18);
  ramp(intake.gain,(.035+load*.21)*(.45+rev));
  const release=keys.shift && onThrottle ? 0 : boost;
  ramp(turbo.oscillator.frequency,690+boost*740+rev*790,.085);
  ramp(turbo.gain,boost*(.021+.037*load));
  ramp(wind.frequency,450+v*1160+release*2600);
  ramp(road,(cabin ? .34 : .52)*v+.49*release+(shiftTime>0 ? .135 : 0)+(keys[' '] ? min(.46,v*2) : 0))
}

$('sound').onclick=()=>{
  if (!audio) {
    if (!window.AudioContext) return teleportNotice('Engine audio unavailable in this browser');
    audio=new AudioContext();
    motor=engineAudio(audio)
  }
  sound=!sound;
  updateSound();
  $('sound').setAttribute('aria-pressed',String(sound));
  $('waves').setAttribute('d',sound ? 'M16 9q3 3 0 6m3-9q6 6 0 12' : 'm16 10 5 5m0-5-5 5')
};
