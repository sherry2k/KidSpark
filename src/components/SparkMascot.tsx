import React from 'react';
import { isWinter } from './WinterDecor';

/**
 * Spark, the KidSpark mascot. Light by design: CSS-only animation (transform and
 * opacity only), no JavaScript timers and no framer-motion loops.
 *
 * Original moods
 *   mode="hello"   waves three times, then stands still and blinks now and then
 *   mode="cheer"   jumps and waves fast with a big open mouth (use on win screens)
 *   mode="wave"    keeps waving non-stop (use on the splash screen)
 *   mode="talk"    moves his mouth and bobs while he speaks (the tappable Spark)
 *   mode="proud"   slow happy wave and a gentle bounce (a good, not perfect, result)
 *   mode="comfort" kind "that's okay" Spark: head tilted, worried brows, small mouth
 *
 * New moves (use these so he is not always waving)
 *   mode="dance"     sways side to side, arm swinging, little music notes float up
 *   mode="spin"      jumps and spins all the way round, then pauses, repeat
 *   mode="jump"      bouncy hops with a hand up and a big smile
 *   mode="peek"      slides in from the right edge, then waves twice (good for entrances)
 *   mode="point"     leans and points out to the side ("look at this!")
 *   mode="think"     head tilted, hand on his face, a thought cloud floats above
 *   mode="surprised" jumps back, big round mouth, a red "!" above
 *   mode="sleepy"    eyes closed, drooping, floating "zzz"
 *
 * Images live in /public/spark/ (body.webp, arm.webp, mouth.webp).
 * In winter (see isWinter() in WinterDecor.tsx) he wears his beanie and scarf:
 * the body image switches to /public/spark/body-winter.webp. Nothing else changes.
 * Set the size with className (for example "w-24"). To position him, put the
 * position classes (absolute, right-2 ...) on a wrapper <div>, not on this component.
 */
const W = 1191;
const H = 1138;

export type SparkMode =
  | 'hello'
  | 'cheer'
  | 'wave'
  | 'talk'
  | 'proud'
  | 'comfort'
  | 'dance'
  | 'spin'
  | 'jump'
  | 'peek'
  | 'point'
  | 'think'
  | 'surprised'
  | 'sleepy';

const CSS = `
@keyframes sp-wave   { 0%{transform:rotate(-4deg)} 6%{transform:rotate(-17deg)} 14%{transform:rotate(9deg)} 22%{transform:rotate(-17deg)} 30%{transform:rotate(9deg)} 38%{transform:rotate(-17deg)} 46%{transform:rotate(9deg)} 54%,100%{transform:rotate(-4deg)} }
@keyframes sp-cheer-arm { from{transform:rotate(-30deg)} to{transform:rotate(16deg)} }
@keyframes sp-jump   { 0%,100%{transform:translateY(0) scale(1,1)} 12%{transform:translateY(0) scale(1.05,.93)} 45%{transform:translateY(-13%) scale(.97,1.04)} 75%{transform:translateY(0) scale(1.03,.96)} }
@keyframes sp-mouth  { from{transform:scale(1.08,1.05)} to{transform:scale(1.2,1.3)} }
@keyframes sp-flap   { 0%{transform:scale(1,.55)} 18%{transform:scale(1.05,1.2)} 38%{transform:scale(.95,.7)} 58%{transform:scale(1.1,1.3)} 78%{transform:scale(1,.6)} 100%{transform:scale(1.05,1.1)} }
@keyframes sp-bob    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4%)} }
@keyframes sp-sway  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3.5%)} }
@keyframes sp-tilt  { 0%,100%{transform:rotate(-5deg) translateY(0)} 50%{transform:rotate(-6.5deg) translateY(1.5%)} }
@keyframes sp-pat   { 0%,100%{transform:rotate(4deg)} 50%{transform:rotate(14deg)} }
@keyframes sp-blink  { 0%,92%,100%{transform:scaleY(0)} 95.5%{transform:scaleY(1)} }
@keyframes sp-line   { 0%,93%,100%{opacity:0} 94.5%,97%{opacity:1} }
.sp-arm{transform-origin:21.33% 53.7%}
.sp-hello .sp-arm{animation:sp-wave 3.6s ease-in-out 0.4s 3 both}
.sp-wave .sp-arm{animation:sp-wave 1.8s ease-in-out infinite}
.sp-talk .sp-arm{animation:sp-wave 1.8s ease-in-out infinite}
.sp-talk .sp-body{animation:sp-bob .5s ease-in-out infinite;transform-origin:50% 100%}
.sp-talk .sp-mouth{animation:sp-flap .55s linear infinite}
.sp-cheer .sp-arm{animation:sp-cheer-arm .42s ease-in-out infinite alternate}
.sp-cheer .sp-body{animation:sp-jump .8s ease-in-out infinite;transform-origin:50% 100%}
.sp-proud .sp-arm{animation:sp-wave 2.8s ease-in-out infinite}
.sp-proud .sp-body{animation:sp-sway 1.6s ease-in-out infinite;transform-origin:50% 100%}
.sp-comfort .sp-arm{animation:sp-pat 2.4s ease-in-out infinite}
.sp-comfort .sp-body{animation:sp-tilt 3s ease-in-out infinite;transform-origin:50% 100%}
.sp-comfort .sp-mouth{transform:scale(.62,.42)}
.sp-comfort .sp-lid{animation-duration:3.2s}
.sp-comfort .sp-line{animation-duration:3.2s}
.sp-brow-fix{display:none}
.sp-comfort .sp-brow-fix{display:block}
.sp-brow{display:none;fill:none;stroke:#4A1D7A;stroke-width:12;stroke-linecap:round}
.sp-comfort .sp-brow{display:block}
.sp-mouth{transform-origin:50% 8%}
.sp-cheer .sp-mouth{animation:sp-mouth .4s ease-in-out infinite alternate}
.sp-lid{fill:#FDDB06;transform-box:fill-box;transform-origin:50% 0%;transform:scaleY(0);animation:sp-blink 5s infinite}
.sp-line{fill:none;stroke:#4A1D7A;stroke-width:9;stroke-linecap:round;opacity:0;animation:sp-line 5s infinite}
@media (prefers-reduced-motion: reduce){ .sp-arm,.sp-body,.sp-mouth,.sp-lid,.sp-line{animation:none!important} }
/* ---- new moves (added on top of hello / cheer / wave / talk / proud / comfort) ---- */
@keyframes sp-dance { 0%,100%{transform:translate(-5%,0) rotate(-7deg)} 25%{transform:translate(0,-6%) rotate(0)} 50%{transform:translate(5%,0) rotate(7deg)} 75%{transform:translate(0,-6%) rotate(0)} }
@keyframes sp-spin  { 0%{transform:rotateY(0) translateY(0)} 12%{transform:rotateY(0) translateY(-10%)} 40%{transform:rotateY(360deg) translateY(-10%)} 52%,100%{transform:rotateY(360deg) translateY(0)} }
@keyframes sp-hop   { 0%,100%{transform:translateY(0) scale(1,1)} 10%{transform:translateY(0) scale(1.08,.88)} 45%{transform:translateY(-24%) scale(.94,1.08)} 80%{transform:translateY(0) scale(1.05,.94)} }
@keyframes sp-peek  { 0%{transform:translate(75%,10%) rotate(22deg)} 60%{transform:translate(-4%,0) rotate(-4deg)} 100%{transform:translate(0,0) rotate(0)} }
@keyframes sp-point { 0%,100%{transform:rotate(-5deg) translateX(0)} 50%{transform:rotate(-8deg) translateX(-3%)} }
@keyframes sp-pointarm { 0%,100%{transform:rotate(-34deg)} 50%{transform:rotate(-22deg)} }
@keyframes sp-dance-arm { from{transform:rotate(-20deg)} to{transform:rotate(55deg)} }
@keyframes sp-think { 0%,100%{transform:rotate(6deg) translateY(0)} 50%{transform:rotate(9deg) translateY(1%)} }
@keyframes sp-shock { 0%{transform:translateY(0) scale(1)} 12%{transform:translateY(-12%) scale(1.06,1.08)} 22%{transform:translateY(0) scale(.98,.96)} 100%{transform:translateY(0) scale(1)} }
@keyframes sp-shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-2%)} 75%{transform:translateX(2%)} }
@keyframes sp-droop { 0%,100%{transform:rotate(-3deg) translateY(1%)} 50%{transform:rotate(-5deg) translateY(3%)} }
@keyframes sp-float { 0%{transform:translate(0,0);opacity:0} 15%{opacity:1} 100%{transform:translate(18%,-70%);opacity:0} }

.sp-dance .sp-body{animation:sp-dance 1s ease-in-out infinite;transform-origin:50% 100%}
.sp-dance .sp-arm{animation:sp-dance-arm .5s ease-in-out infinite alternate}
.sp-dance .sp-mouth{animation:sp-mouth .5s ease-in-out infinite alternate}

.sp-spin{perspective:700px}
.sp-spin .sp-body{animation:sp-spin 3.2s ease-in-out infinite;transform-origin:50% 60%}
.sp-spin .sp-arm{animation:sp-dance-arm .5s ease-in-out infinite alternate}
.sp-spin .sp-mouth{animation:sp-mouth .6s ease-in-out infinite alternate}

.sp-jump .sp-body{animation:sp-hop 1.1s ease-in-out infinite;transform-origin:50% 100%}
.sp-jump .sp-arm{animation:sp-dance-arm .4s ease-in-out infinite alternate}
.sp-jump .sp-mouth{animation:sp-mouth .55s ease-in-out infinite alternate}

.sp-peek .sp-body{animation:sp-peek .8s cubic-bezier(.2,1.3,.4,1) both;transform-origin:50% 100%}
.sp-peek .sp-arm{animation:sp-wave 1.8s ease-in-out .9s 2 both}

.sp-point .sp-body{animation:sp-point 1.4s ease-in-out infinite;transform-origin:50% 100%}
.sp-point .sp-arm{animation:sp-pointarm 1.4s ease-in-out infinite}

.sp-think .sp-body{animation:sp-think 3s ease-in-out infinite;transform-origin:50% 100%}
.sp-think .sp-arm{transform:rotate(52deg)}
.sp-think .sp-mouth{transform:scale(.6,.5)}
.sp-think::after{content:'💭';position:absolute;right:-8%;top:-14%;font-size:var(--sp-bubble,26px);animation:sp-bob 2s ease-in-out infinite}

.sp-surprised .sp-body{animation:sp-shock 2.2s ease-out infinite,sp-shake .18s linear 3 .45s;transform-origin:50% 100%}
.sp-surprised .sp-arm{transform:rotate(72deg)}
.sp-surprised .sp-mouth{transform:scale(1.25,1.7)}
.sp-surprised::after{content:'❗';position:absolute;right:-4%;top:-12%;font-size:var(--sp-bubble,26px);animation:sp-bob .5s ease-in-out infinite}

.sp-sleepy .sp-body{animation:sp-droop 4s ease-in-out infinite;transform-origin:50% 100%}
.sp-sleepy .sp-arm{transform:rotate(-52deg)}
.sp-sleepy .sp-mouth{transform:scale(.5,.4)}
.sp-sleepy .sp-lid{animation:none;transform:scaleY(1)}
.sp-sleepy .sp-line{animation:none;opacity:1}
.sp-sleepy::after{content:'💤';position:absolute;right:-6%;top:-6%;font-size:var(--sp-bubble,26px);animation:sp-float 3s ease-out infinite}
.sp-dance::after{content:'🎵';position:absolute;right:-6%;top:6%;font-size:var(--sp-bubble,26px);animation:sp-float 1.6s ease-out infinite}
`;

const SparkMascot: React.FC<{ mode?: SparkMode; className?: string }> = ({ mode = 'hello', className = '' }) => {
  const bodySrc = isWinter() ? '/spark/body-winter.webp' : '/spark/body.webp';
  return (
  <div className={className} style={{ aspectRatio: `${W} / ${H}` }} role="img" aria-label="Spark, the KidSpark star">
    <style>{CSS}</style>
    <div className={`sp-${mode}`} style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div className="sp-body" style={{ position: 'absolute', inset: 0 }}>
        <img className="sp-arm" src="/spark/arm.webp" alt="" aria-hidden="true" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <img src={bodySrc} alt="" aria-hidden="true" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
          <ellipse className="sp-lid" cx="496.5" cy="534" rx="82.5" ry="89" />
          <ellipse className="sp-lid" cx="764.5" cy="513" rx="82.5" ry="89" />
          <defs>
            <filter id="sp-soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="7" /></filter>
          </defs>
          {/* comfort mode: cover his happy brows with face colour, then draw worried ones */}
          <g className="sp-brow-fix" filter="url(#sp-soft)">
            <ellipse cx="474" cy="386" rx="56" ry="38" fill="#FDDF1C" />
            <ellipse cx="764" cy="360" rx="52" ry="34" fill="#FEDD0F" />
          </g>
          <path className="sp-brow" d="M432 424 Q490 392 560 366" />
          <path className="sp-brow" d="M830 404 Q770 366 700 342" />
          <path className="sp-line" d="M443 566 A54 11 0 0 0 551 566" />
          <path className="sp-line" d="M711 545 A54 11 0 0 0 819 545" />
        </svg>
        <img
          className="sp-mouth"
          src="/spark/mouth.webp"
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ position: 'absolute', left: `${(543 / W) * 100}%`, top: `${(596 / H) * 100}%`, width: `${(194 / W) * 100}%`, height: `${(157 / H) * 100}%` }}
        />
      </div>
    </div>
  </div>
  );
};

export default SparkMascot;
