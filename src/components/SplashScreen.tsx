'use client';

import styled, { keyframes, css } from 'styled-components';

interface SplashScreenProps {
  fading: boolean;
}

const ORBIT_RADII = [44, 40, 48, 42, 46, 38];

const PARTICLE_COLORS = [
  'rgba(255,255,255,1)',
  'rgba(167,199,255,1)',
  'rgba(255,255,255,1)',
  'rgba(196,181,253,1)',
  'rgba(255,255,255,1)',
  'rgba(167,199,255,1)',
];

export default function SplashScreen({ fading }: SplashScreenProps) {
  return (
    <Splash $fading={fading}>
      <TopZone>
        <SplashLogo>Taskly</SplashLogo>
      </TopZone>

      <CenterZone>
        <LoaderArea>
          <RingOuter />
          <RingInner />
          <Nucleus />
          {[0,1,2,3,4,5].map((i) => (
            <Particle key={i} $i={i} />
          ))}
          <TrailRing $delay={0} />
          <TrailRing $delay={1} />
          <TrailRing $delay={2} />
        </LoaderArea>
        <LoadingText>Cargando</LoadingText>
      </CenterZone>

      <BottomZone />
    </Splash>
  );
}

const fadeOut = keyframes`
  from { opacity: 1; }
  to   { opacity: 0; }
`;

const nucleusPulse = keyframes`
  0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255,255,255,0.4); }
  50%       { transform: scale(1.2); box-shadow: 0 0 0 12px rgba(255,255,255,0); }
`;

const orbitSpin = keyframes`
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
`;

const ringExpand = keyframes`
  0%   { transform: scale(0.4); opacity: 0.7; }
  100% { transform: scale(2.4); opacity: 0; }
`;

const ringRotate = keyframes`
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
`;

const ringRotateReverse = keyframes`
  from { transform: rotate(0deg); }
  to   { transform: rotate(-360deg); }
`;

const logoIn = keyframes`
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const textPulse = keyframes`
  0%, 100% { opacity: 0.45; letter-spacing: 3px; }
  50%       { opacity: 0.85; letter-spacing: 4px; }
`;

const Splash = styled.div<{ $fading: boolean }>`
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: linear-gradient(180deg, #1a56db 0%, #2563eb 35%, #3b82f6 65%, #60a5fa 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  ${({ $fading }) => $fading && css`
    animation: ${fadeOut} 0.35s ease forwards;
  `}
`;

const TopZone = styled.div`
  flex: 1;
  display: flex;
  align-items: flex-end;
  padding-bottom: 2.5rem;
`;

const CenterZone = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.75rem;
  flex-shrink: 0;
`;

const BottomZone = styled.div`
  flex: 1;
`;

const SplashLogo = styled.div`
  font-size: clamp(2rem, 8vw, 3rem);
  font-weight: 900;
  font-style: italic;
  color: #ffffff;
  letter-spacing: -1px;
  white-space: nowrap;
  animation: ${logoIn} 0.4s ease forwards;
  text-shadow: 0 2px 24px rgba(0,0,0,0.12);
`;

const LoaderArea = styled.div`
  position: relative;
  width: clamp(100px, 28vw, 130px);
  height: clamp(100px, 28vw, 130px);
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Nucleus = styled.div`
  position: absolute;
  width: clamp(18px, 5vw, 24px);
  height: clamp(18px, 5vw, 24px);
  border-radius: 50%;
  background: #ffffff;
  z-index: 4;
  animation: ${nucleusPulse} 1.8s ease-in-out infinite;
`;

const RingOuter = styled.div`
  position: absolute;
  width: clamp(82px, 23vw, 100px);
  height: clamp(82px, 23vw, 100px);
  border-radius: 50%;
  border: 1.5px solid rgba(255,255,255,0.18);
  animation: ${ringRotate} 9s linear infinite;
  z-index: 1;
`;

const RingInner = styled.div`
  position: absolute;
  width: clamp(54px, 15vw, 66px);
  height: clamp(54px, 15vw, 66px);
  border-radius: 50%;
  border: 1px dashed rgba(255,255,255,0.22);
  animation: ${ringRotateReverse} 5.5s linear infinite;
  z-index: 1;
`;

const Particle = styled.div<{ $i: number }>`
  position: absolute;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${({ $i }) => PARTICLE_COLORS[$i]};
  box-shadow: 0 0 5px 2px ${({ $i }) => PARTICLE_COLORS[$i]};
  z-index: 3;
  top: 50%;
  left: 50%;
  margin-top: -3.5px;
  margin-left: -3.5px;
  animation: ${orbitSpin} ${({ $i }) => 2.6 + $i * 0.15}s linear infinite;
  animation-delay: ${({ $i }) => $i * -0.4}s;

  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: inherit;
    margin-top: -3.5px;
    margin-left: ${({ $i }) => ORBIT_RADII[$i]}px;
  }
`;

const TrailRing = styled.div<{ $delay: number }>`
  position: absolute;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1.5px solid rgba(255,255,255,0.45);
  z-index: 2;
  animation: ${ringExpand} 2.6s ease-out infinite;
  animation-delay: ${({ $delay }) => $delay * 0.87}s;
`;

const LoadingText = styled.p`
  color: rgba(255,255,255,0.6);
  font-size: clamp(10px, 2.5vw, 11px);
  font-weight: 600;
  letter-spacing: 4px;
  text-transform: uppercase;
  margin: 0;
  animation: ${textPulse} 2s ease-in-out infinite;
`;
