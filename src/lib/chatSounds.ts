/** Gentle, short notification tones. Browsers may require a prior user gesture. */
export function playChatTone(kind:'partner'|'family'){
 try{
  const AudioCtx=window.AudioContext;
  if(!AudioCtx)return;
  const ctx=new AudioCtx();
  if(ctx.state==='suspended'){void ctx.close();return;}
  const notes=kind==='partner'?[660,880]:[523,659,784];
  notes.forEach((hz,i)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+i*0.12;
   osc.type='sine';osc.frequency.value=hz;
   gain.gain.setValueAtTime(0.0001,start);
   gain.gain.exponentialRampToValueAtTime(0.065,start+0.015);
   gain.gain.exponentialRampToValueAtTime(0.0001,start+0.18);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+0.2);
  });
  window.setTimeout(()=>{void ctx.close()},1000);
 }catch{/* No audio permission: chat remains functional. */}
}
