import { Composition, Still } from 'remotion';
import { Cut } from './compositions/Cut.jsx';
import { HERO_LOOP_FRAMES, HeroLoop } from './compositions/HeroLoop.jsx';
import { ReelCover } from './compositions/ReelCover.jsx';
import { VARIANTS } from './timeline.js';
import { VARIANTS_V3 } from './v3/timeline.js';
import { V3CoverPortrait, V3Thumb } from './v3/Cover.jsx';
import { V3Cut } from './v3/V3Cut.jsx';

export function RemotionRoot() {
  return (
    <>
      {Object.entries(VARIANTS).map(([key, v]) => (
        <Composition key={key} id={v.id} component={Cut} defaultProps={{ variant: key }} durationInFrames={v.durationInFrames} fps={60} width={v.width} height={v.height} />
      ))}
      {/* v3: "Satu hari bersama iMuslim" — reel 9:16 & film 16:9 dari timeline yang sama */}
      {Object.values(VARIANTS_V3).map((v) => (
        <Composition key={v.id} id={v.id} component={V3Cut} durationInFrames={v.durationInFrames} fps={60} width={v.width} height={v.height} />
      ))}
      <Composition id="IMuslimHeroLoop" component={HeroLoop} durationInFrames={HERO_LOOP_FRAMES} fps={60} width={1920} height={1080} />
      <Still id="IMuslimReelCover" component={ReelCover} width={1080} height={1920} />
      <Still id="IMuslimV3Cover" component={V3CoverPortrait} width={1080} height={1920} />
      <Still id="IMuslimV3Thumb" component={V3Thumb} width={1280} height={720} />
    </>
  );
}
