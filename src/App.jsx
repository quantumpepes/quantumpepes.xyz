import React, { useRef, useState, Suspense, useMemo } from "react";
import { Canvas, useFrame, extend, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, shaderMaterial } from "@react-three/drei";
import { EffectComposer, Bloom, ChromaticAberration, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

/* =============================
   Game Logic
============================= */

function determineOutcome() {
  return Math.random() < 0.35 ? "FROG" : "FART";
}

/* =============================
   COSMIC BACKGROUND (DIALED DOWN 20%)
============================= */

const CosmicMaterial = shaderMaterial(
  { time: 0 },
  `varying vec2 vUv;
   void main(){
     vUv = uv;
     gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
   }`,
  `uniform float time;
   varying vec2 vUv;
   vec3 rainbow(float t){
     return vec3(
       0.5 + 0.5*sin(t),
       0.5 + 0.5*sin(t + 2.0),
       0.5 + 0.5*sin(t + 4.0)
     );
   }
   void main(){
     vec2 uv = (vUv - 0.5) * 0.75;
     float r = length(uv);
     float swirl = sin(r * 18.0 - time * 2.0);
     float glow = smoothstep(1.4, 0.0, r);
     vec3 deepSpace = vec3(0.01,0.01,0.05);
     vec3 spectrum = rainbow(time + r*6.0);
     vec3 col = mix(deepSpace, spectrum * 0.8, glow); // 20% reduction
     col += spectrum * swirl * 0.25; // reduced intensity
     gl_FragColor = vec4(col,1.0);
   }`
);

extend({ CosmicMaterial });

function CosmicBackground() {
  const ref = useRef();
  useFrame((state) => {
    if (ref.current) ref.current.time = state.clock.elapsedTime;
  });
  return (
    <mesh scale={[900,900,1]} position={[0,0,-300]}>
      <planeGeometry args={[1,1]} />
      <cosmicMaterial ref={ref} attach="material" />
    </mesh>
  );
}

/* =============================
   STARFIELD
============================= */

function Starfield() {
  const ref = useRef();
  const count = 9000;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i=0;i<count;i++){
      arr[i*3]=(Math.random()-0.5)*900;
      arr[i*3+1]=(Math.random()-0.5)*900;
      arr[i*3+2]=-Math.random()*900;
    }
    return arr;
  },[]);

  useFrame(()=>{
    if(ref.current) ref.current.rotation.y+=0.0006;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length/3} array={positions} itemSize={3}/>
      </bufferGeometry>
      <pointsMaterial size={0.7} color="#ffffff" opacity={0.8} transparent />
    </points>
  );
}

/* =============================
   ENLIGHTENED FROG (FULL AURA MODE)
============================= */

function FrogStatue(){
  const ref=useRef();
  const runeRef=useRef();
  const haloRef=useRef();

  useFrame((state)=>{
    if(!ref.current) return;
    ref.current.rotation.y+=0.01;
    ref.current.position.y=Math.sin(state.clock.elapsedTime*1.2)*0.12;

    if(runeRef.current) runeRef.current.rotation.z+=0.02;
    if(haloRef.current) haloRef.current.rotation.y+=0.015;
  });

  return(
    <group ref={ref}>

      {/* Body */}
      <mesh position={[0,0.2,0]}>
        <sphereGeometry args={[1.4,64,64]} />
        <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={5} metalness={1} roughness={0.05}/>
      </mesh>

      {/* Head */}
      <mesh position={[0,1.5,0]}>
        <sphereGeometry args={[0.9,64,64]} />
        <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={5} metalness={1} roughness={0.05}/>
      </mesh>

      {/* Eyes */}
      <mesh position={[0.35,1.8,0.7]}>
        <sphereGeometry args={[0.18,32,32]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1}/>
      </mesh>
      <mesh position={[-0.35,1.8,0.7]}>
        <sphereGeometry args={[0.18,32,32]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1}/>
      </mesh>

      {/* Cross-leg base */}
      <mesh position={[0,-0.9,0]} rotation={[Math.PI/2,0,0]}>
        <torusGeometry args={[1.2,0.35,32,100]} />
        <meshStandardMaterial color="#00ffaa" emissive="#00ffaa" emissiveIntensity={2}/>
      </mesh>

      {/* Rune Ring */}
      <mesh ref={runeRef} position={[0,-1.2,0]} rotation={[Math.PI/2,0,0]}>
        <ringGeometry args={[1.8,2.1,64]} />
        <meshBasicMaterial color="#00ffff" transparent opacity={0.6}/>
      </mesh>

      {/* Halo Particles */}
      <mesh ref={haloRef}>
        <torusGeometry args={[3,0.05,16,200]} />
        <meshBasicMaterial color="#00ffff" />
      </mesh>

      {/* Crown Beam */}
      <mesh position={[0,5,0]} rotation={[Math.PI/2,0,0]}>
        <coneGeometry args={[1.2,8,32,1,true]} />
        <meshBasicMaterial color="#00ffff" transparent opacity={0.12}/>
      </mesh>

    </group>
  );
}

function FartCloud(){
  const ref=useRef();
  useFrame(()=>{
    if(!ref.current) return;
    ref.current.scale.multiplyScalar(1.02);
  });
  return(
    <mesh ref={ref}>
      <sphereGeometry args={[2.4,64,64]} />
      <meshStandardMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={4} transparent opacity={0.6}/>
    </mesh>
  );
}

/* =============================
   QUANTUM BOX
============================= */

function QuantumBox({opened,onOpen,walletConnected,result}){
  const baseRef=useRef();
  const lidRef=useRef();

  useFrame((state)=>{
    if(baseRef.current && !opened) baseRef.current.rotation.y+=0.008;
    if(baseRef.current) baseRef.current.position.y=Math.sin(state.clock.elapsedTime)*0.2;
    if(lidRef.current){
      lidRef.current.rotation.x=THREE.MathUtils.lerp(lidRef.current.rotation.x, opened? -Math.PI/1.5:0,0.06);
    }
  });

  return(
    <group>
      <mesh ref={baseRef} onClick={()=>{ if(walletConnected && !opened) onOpen(); }}>
        <boxGeometry args={[3.6,3.6,3.6]}/>
        <meshStandardMaterial color="#050510" emissive="#00ffff" emissiveIntensity={1.4} metalness={1} roughness={0.05} wireframe/>
      </mesh>

      <mesh ref={lidRef} position={[0,1.8,0]}>
        <boxGeometry args={[3.6,0.5,3.6]}/>
        <meshStandardMaterial color="#050510" emissive="#00ffff" emissiveIntensity={1.4} metalness={1} roughness={0.05} wireframe/>
      </mesh>

      {opened && result==="FROG" && <FrogStatue/>}
      {opened && result==="FART" && <FartCloud/>}
    </group>
  );
}

/* =============================
   CAMERA PUSH
============================= */

function CameraRig({opened}){
  const {camera}=useThree();
  useFrame(()=>{
    const target=opened?12:18;
    camera.position.z=THREE.MathUtils.lerp(camera.position.z,target,0.05);
  });
  return null;
}

/* =============================
   SCENE
============================= */

function Scene(props){
  return(
    <Canvas style={{width:"100vw",height:"100vh"}} camera={{position:[0,2,18],fov:55}}>
      <color attach="background" args={["#000010"]}/>
      <ambientLight intensity={0.25}/>
      <directionalLight position={[5,5,5]} intensity={1.2}/>
      <Environment preset="night"/>
      <Suspense fallback={null}>
        <CosmicBackground/>
        <Starfield/>
        <QuantumBox {...props}/>
      </Suspense>
      <CameraRig opened={props.opened}/>
      <EffectComposer>
        <Bloom intensity={1.2} luminanceThreshold={0.3}/>
        <ChromaticAberration offset={[0.0012,0.0012]}/>
        <Vignette eskil={false} offset={0.15} darkness={0.9}/>
      </EffectComposer>
      <OrbitControls enableZoom/>
    </Canvas>
  );
}

/* =============================
   MAIN APP (UNCHANGED UI LOGIC)
============================= */

export default function App(){
  const [walletConnected,setWalletConnected]=useState(false);
  const [opened,setOpened]=useState(false);
  const [result,setResult]=useState(null);

  const triggerFlip=()=>{
    const outcome=determineOutcome();
    setOpened(true);
    setTimeout(()=>setResult(outcome),500);
  };

  const reset=()=>{ setOpened(false); setResult(null); };

  const VoxelText=({text,size=80})=>{
    const letters=text.split("");

    return(
      <div style={{display:"inline-block",perspective:"1200px"}}>
        {letters.map((l,i)=>{
          const delay=i*0.05;
          return(
          <span key={i}
            style={{
              position:"relative",
              display:"inline-block",
              fontFamily:"Courier New, monospace",
              fontWeight:900,
              fontSize:size,
              marginRight:8,
              transformStyle:"preserve-3d",
              animation:`letterFloat 3s ease-in-out ${delay}s infinite`,
            }}>

            <span style={{
              position:"absolute",
              inset:0,
              color:"#000",
              transform:"translateZ(-18px)",
              textShadow:`4px 4px 0 #000,8px 8px 0 #000,12px 12px 0 #000,16px 16px 0 rgba(0,0,0,0.7)`
            }}>{l}</span>

            <span style={{
              position:"relative",
              background:"linear-gradient(90deg, red, orange, yellow, lime, cyan, blue, violet)",
              backgroundSize:"800% 100%",
              WebkitBackgroundClip:"text",
              WebkitTextFillColor:"transparent",
              animation:`rainbowShift 6s linear infinite, shimmer 4s ease-in-out infinite`,
              transform:"translateZ(22px)",
              textShadow:"0 0 18px rgba(255,255,255,0.4)"
            }}>{l}</span>

          </span>
        )})}
      </div>
    );
  };

  return(
    <div style={{width:"100vw",height:"100vh",background:"#000",position:"relative"}}>

      <div style={{position:"absolute",top:40,width:"100%",textAlign:"center",zIndex:20,pointerEvents:"none"}}>
        <VoxelText text="QUANTUM FLIP" size={90}/>
      </div>

      <div style={{position:"absolute",top:30,right:30,zIndex:30}}>
        <button
          onClick={()=>setWalletConnected(true)}
          style={{
            padding:"16px 32px",
            fontFamily:"Courier New, monospace",
            fontWeight:900,
            fontSize:18,
            border:"4px solid #000",
            cursor:"pointer",
            background:"linear-gradient(120deg,#FFD700,#fff3a0,#b8860b,#FFD700)",
            backgroundSize:"300% 100%",
            animation:"goldShimmer 4s linear infinite",
            boxShadow:"6px 6px 0 #000"
          }}>
          {walletConnected?"CONNECTED":"CONNECT WALLET"}
        </button>
      </div>

      <Scene opened={opened} onOpen={triggerFlip} walletConnected={walletConnected} result={result}/>

      {opened && result && (
        <div style={{position:"absolute",bottom:80,width:"100%",textAlign:"center",zIndex:30}}>
          <VoxelText text={result==="FROG"?"QUANTUM WIN":"COSMIC LOSS"} size={48}/>
          <div style={{marginTop:30}}>
            <button onClick={reset} style={{
              padding:"16px 36px",
              fontFamily:"Courier New, monospace",
              fontWeight:900,
              fontSize:18,
              border:"4px solid #000",
              cursor:"pointer",
              background:"linear-gradient(145deg,#ff00ff,#8a008a)",
              boxShadow:"6px 6px 0 #000",
              zIndex:40
            }}>REQUANTIFY</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes goldShimmer{0%{background-position:0% 0}100%{background-position:300% 0}}
        @keyframes rainbowShift{0%{background-position:0% 0}100%{background-position:800% 0}}
        @keyframes letterFloat{0%,100%{ transform: translateY(0px) rotateX(0deg);}50%{ transform: translateY(-10px) rotateX(6deg);}}
        @keyframes shimmer{0%,100%{ filter: brightness(1);}50%{ filter: brightness(1.4);}}
      `}</style>

    </div>
  );
}
