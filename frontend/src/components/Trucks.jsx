import React, { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";

function Truck({ truck, cellSize, heightGrid, cols }) {
  const meshRef = useRef();
  const currentPos = useRef(new THREE.Vector3());
  const currentRot = useRef(0);

  const [r, c] = truck.cell;
  const targetX = (c + 0.5) * cellSize;
  const targetZ = (r + 0.5) * cellSize;

  // Look up height from grid
  const cellIdx = r * cols + c;
  const targetY = (heightGrid && heightGrid[cellIdx]) ? heightGrid[cellIdx] : 0.0;

  // RGB color from [0, 255]
  const trkColor = `rgb(${truck.color[0]}, ${truck.color[1]}, ${truck.color[2]})`;

  // Initialize position on first render
  useEffect(() => {
    currentPos.current.set(targetX, targetY, targetZ);
    if (meshRef.current) {
      meshRef.current.position.copy(currentPos.current);
    }
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Lerp position
    const lerpSpeed = 5 * delta;
    currentPos.current.x += (targetX - currentPos.current.x) * lerpSpeed;
    currentPos.current.y += (targetY - currentPos.current.y) * lerpSpeed;
    currentPos.current.z += (targetZ - currentPos.current.z) * lerpSpeed;

    meshRef.current.position.copy(currentPos.current);

    // Calculate heading angle based on movement direction
    const dx = targetX - currentPos.current.x;
    const dz = targetZ - currentPos.current.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist > 0.05) {
      const targetAngle = Math.atan2(dx, dz);
      // Simple angular interpolation to prevent spinning
      let diff = targetAngle - currentRot.current;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      currentRot.current += diff * lerpSpeed * 1.5;
      meshRef.current.rotation.y = currentRot.current;
    }
  });

  // Scale factors based on truck config or defaults
  const width = truck.width_m || 6.0;
  const length = truck.length_m || 10.0;
  const heightVal = 3.5;

  return (
    <group ref={meshRef}>
      {/* 3D Composite Truck Mesh */}
      <group position={[0, heightVal / 2, 0]}>
        {/* Chassis */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width, 1.2, length]} />
          <meshStandardMaterial color="#1f1e1d" roughness={0.9} />
        </mesh>

        {/* Dump Bed (Colored) */}
        <mesh castShadow receiveShadow position={[0, 1.3, -0.5]}>
          <boxGeometry args={[width - 0.4, 1.8, length - 2.0]} />
          <meshStandardMaterial color={trkColor} roughness={0.5} metalness={0.4} />
        </mesh>

        {/* Cabin */}
        <mesh castShadow receiveShadow position={[width / 3, 1.2, length / 2 - 1.2]}>
          <boxGeometry args={[width / 3, 1.6, 2.0]} />
          <meshStandardMaterial color="#eeeeee" roughness={0.2} metalness={0.8} />
        </mesh>

        {/* Cabin Top Grill / Amber Light */}
        <mesh position={[width / 3, 2.1, length / 2 - 1.2]}>
          <boxGeometry args={[0.6, 0.2, 0.6]} />
          <meshStandardMaterial
            color={truck.state === "DUMPING" ? "#ff0000" : truck.state === "STAGING" ? "#ffff00" : "#ff8800"}
            emissive={truck.state === "DUMPING" ? "#ff0000" : truck.state === "STAGING" ? "#ffff00" : "#ff8800"}
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>

      {/* Floating Billboard HUD for Truck details */}
      <group position={[0, heightVal + 2.5, 0]}>
        <Text
          fontSize={1.8}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineColor="#000000"
          outlineWidth={0.15}
        >
          {`${truck.id} [${truck.state}]`}
        </Text>
      </group>
    </group>
  );
}

export function Trucks({ trucks, cellSize, heightGrid, cols }) {
  if (!trucks || trucks.length === 0) return null;

  return (
    <group>
      {trucks.map((truck) => (
        // Render only if state is not DONE
        truck.state !== "DONE" && (
          <Truck
            key={truck.id}
            truck={truck}
            cellSize={cellSize}
            heightGrid={heightGrid}
            cols={cols}
          />
        )
      ))}
    </group>
  );
}
