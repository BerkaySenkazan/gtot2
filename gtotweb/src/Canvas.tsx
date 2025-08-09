import { OrbitControls } from "@react-three/drei";
import {
  useFrame,
  Canvas,
  useLoader,
  type ThreeEvent,
} from "@react-three/fiber";
import React, { useEffect, useState } from "react";
import { Suspense, useRef } from "react";
import {
  DirectionalLight,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PointLight,
} from "three";
import { DRACOLoader, GLTFLoader } from "three/examples/jsm/Addons.js";

function useDracoGLTF(url: string) {
  return useLoader(GLTFLoader, url, (loader) => {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.6/"
    ); // path to draco decoder files
    loader.setDRACOLoader(dracoLoader);
  });
}

const hoverMaterial = new MeshStandardMaterial({
  color: "blue",
  emissive: "blue",
  emissiveIntensity: 0,
  wireframe: true,
});

const clickMaterial = new MeshStandardMaterial({
  color: "blue",
  emissive: "blue",
  emissiveIntensity: 0.5,
  wireframe: false,
});

type RecursiveMeshProps = {
  object: Object3D;
  hoveredId: string | null;
  clickedId: string | null;
  hoverMaterial: Material;
  clickMaterial: Material;
  originalMaterials: React.MutableRefObject<Map<string, Material>>;
  setClickedId: (id: string | null) => void;
  setHoveredId: (id: string | null) => void;
};

function getMaterial(mat: Material | Material[]): Material {
  return Array.isArray(mat) ? mat[0] : mat;
}

export function RecursiveMesh({
  object,
  hoveredId,
  clickedId,
  hoverMaterial,
  clickMaterial,
  originalMaterials,
  setClickedId,
  setHoveredId,
}: RecursiveMeshProps) {
  // Event handlers
  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const mesh = e.object as Mesh;
    if (clickedId !== mesh.name) setHoveredId(mesh.name);
  };

  const onPointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredId(null);
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const mesh = e.object as Mesh;
    setClickedId(mesh.name);
  };

  return (
    <>
      {object.children.map((child) => {
        if ((child as Mesh).isMesh) {
          const mesh = child as Mesh;
          // Ensure original material cached
          if (!originalMaterials.current.has(mesh.uuid)) {
            originalMaterials.current.set(
              mesh.uuid,
              getMaterial(mesh.material)
            );
          }

          // Decide which material to use
          let material = originalMaterials.current.get(mesh.uuid)!;
          if (clickedId === mesh.name) {
            material = clickMaterial;
          } else if (hoveredId === mesh.name) {
            material = hoverMaterial;
          }

          return (
            <mesh
              key={mesh.uuid}
              geometry={mesh.geometry}
              material={material}
              name={mesh.name}
              castShadow
              receiveShadow
              onPointerOver={onPointerOver}
              onPointerOut={onPointerOut}
              onPointerDown={onPointerDown}
            />
          );
        }

        if (child.children.length > 0) {
          return (
            <group key={child.uuid}>
              <RecursiveMesh
                object={child}
                hoveredId={hoveredId}
                clickedId={clickedId}
                hoverMaterial={hoverMaterial}
                clickMaterial={clickMaterial}
                originalMaterials={originalMaterials}
                setHoveredId={setHoveredId}
                setClickedId={setClickedId}
              />
            </group>
          );
        }

        return null;
      })}
    </>
  );
}

function Model({
  url,
  hoverMaterial,
  clickMaterial,
  clickedId,
  setClickedId,
  hoveredId,
  setHoveredId,
}: {
  url: string;
  hoverMaterial: Material;
  clickMaterial: Material;
  clickedId: string | null;
  setClickedId: (id: string | null) => void;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
}) {
  const gltf = useDracoGLTF(url);
  const groupRef = React.useRef<Group>(null!);

  const originalMaterials = React.useRef<Map<string, Material>>(new Map());

  React.useEffect(() => {
    if (!gltf.scene) return;
    gltf.scene.traverse((child) => {
      if ((child as Mesh).isMesh) {
        const mesh = child as Mesh;
        if (!originalMaterials.current.has(mesh.uuid)) {
          originalMaterials.current.set(mesh.uuid, getMaterial(mesh.material));
        }
      }
    });
  }, [gltf]);

  return (
    <group ref={groupRef}>
      <RecursiveMesh
        object={gltf.scene}
        hoveredId={hoveredId}
        clickedId={clickedId}
        hoverMaterial={hoverMaterial}
        clickMaterial={clickMaterial}
        originalMaterials={originalMaterials}
        setClickedId={setClickedId}
        setHoveredId={setHoveredId}
      />
    </group>
  );
}

type ModelWithHoverProps = {
  url: string;
};

export function ModelWithHover({ url }: ModelWithHoverProps) {
  const gltf = useLoader(GLTFLoader, url);
  const groupRef = useRef<Group>(null!);
  const [hovered, setHovered] = useState(false);

  // On mount, attach event handlers imperatively to each mesh inside the model
  useEffect(() => {
    if (!groupRef.current) return;

    groupRef.current.traverse((child: Object3D) => {
      if ((child as Mesh).isMesh) {
        const mesh = child as Mesh;
        // @ts-ignore: React Three Fiber attaches these events to the mesh objects dynamically
        mesh.onPointerOver = (e) => {
          e.stopPropagation();
          setHovered(true);
        };
        // @ts-ignore
        mesh.onPointerOut = (e) => {
          e.stopPropagation();
          setHovered(false);
        };
      }
    });
  }, [gltf]);

  // Scale group on hover for highlight
  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.scale.setScalar(hovered ? 1.1 : 1);
    }
  });

  return <primitive ref={groupRef} object={gltf.scene} />;
}

type LightWithHelperProps = {
  color?: string;
  pos?: [number, number, number];
  intensity?: number;
};

function MoodySpaceLights() {
  const mainLight = useRef<DirectionalLight>(null!);
  const backLight = useRef<DirectionalLight>(null!);
  const rimLight = useRef<PointLight>(null!);

  return (
    <>
      {/* Main key light - soft warm */}
      <directionalLight
        ref={mainLight}
        position={[8, 10, 5]}
        intensity={1.5}
        color="#ffccaa"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />

      {/* Back light - cool blue for contrast */}
      <directionalLight
        ref={backLight}
        position={[-10, 5, -8]}
        intensity={0.8}
        color="#88aaff"
      />

      {/* Rim light - purple accent */}
      <pointLight
        ref={rimLight}
        position={[0, 4, 6]}
        intensity={1.2}
        color="#aa88ff"
        distance={20}
      />

      {/* Ambient space glow */}
      <ambientLight intensity={0.3} color="#222233" />

      {/* Subtle hemisphere light for smooth gradients */}
      <hemisphereLight groundColor="#110011" intensity={0.2} />
    </>
  );
}

export function CanvasContent({
  url,
  rotate,
  hoveredId,
  setHoveredId,
  clickedId,
  setClickedId,
}: {
  url: string;
  rotate: boolean;
  hoveredId: string | null;
  clickedId: string | null ;
  setClickedId: (id: string | null) => void;
  setHoveredId: (id: string | null) => void;
}) {
  return (
    <Canvas
      shadows
      style={{ width: "70%", height: "70%" }}
      className="w-fill h-fill z-30"
      camera={{ fov: 60, position: [0, 0, 4.5] }}
    >
      <Suspense fallback={<>Loading...</>}>
        <Model
                  //   rotate={rotate}
                  url={url}
                  hoveredId={hoveredId}
                  setHoveredId={setHoveredId}
                  clickedId={clickedId}
                  setClickedId={setClickedId} hoverMaterial={hoverMaterial} clickMaterial={clickMaterial}        />
      </Suspense>
      <MoodySpaceLights />
      <OrbitControls enableZoom={false} zoom0={2} />
    </Canvas>
  );
}
