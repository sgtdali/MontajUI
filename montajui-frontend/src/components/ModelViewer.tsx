import React, { Suspense, useState, useCallback, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

interface HighlightableBoxProps {
  id: string;
  position: [number, number, number];
  highlightedItemId: string | null;
}

function HighlightableBox({ id, position, highlightedItemId }: HighlightableBoxProps) {
  const meshRef = useRef<any>(null);
  const isHighlighted = id === highlightedItemId;
  const color = isHighlighted ? '#e91e63' : 'royalblue';
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.2;
    }
  });
  return (
    <mesh position={position} ref={meshRef}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color={color}
        emissive={isHighlighted ? color : '#000000'}
        emissiveIntensity={isHighlighted ? 0.5 : 0}
        toneMapped={false}
      />
    </mesh>
  );
}

type EbomItem = { id: string; name: string; parentId: string | null };
const dummyEBOM: EbomItem[] = [
  { id: 'ebom-001', name: 'Ana Şasi Grubu', parentId: null },
  { id: 'ebom-002', name: 'Şasi Alt Plakası', parentId: 'ebom-001' },
  { id: 'ebom-003', name: 'Sol Yan Braket', parentId: 'ebom-001' },
  { id: 'ebom-004', name: 'Sağ Yan Braket', parentId: 'ebom-001' },
  { id: 'ebom-005', name: 'Kabin Grubu', parentId: null },
  { id: 'ebom-006', name: 'Kabin Kapısı', parentId: 'ebom-005' },
  { id: 'ebom-007', name: 'Pencere', parentId: 'ebom-006' },
];
function ModelViewer() {
  const [mbomItems, setMbomItems] = useState<EbomItem[]>([]);
  const [isDragOver, setDragOver] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);

  const onDragStart = (event: React.DragEvent<HTMLLIElement>, item: EbomItem) => {
    event.dataTransfer.setData('application/mbom-item', JSON.stringify(item));
    event.dataTransfer.effectAllowed = 'move';
  };
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOver(true);
  }, []);
  const onDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);
  const onDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const itemJson = event.dataTransfer.getData('application/mbom-item');
    if (!itemJson) return;
    const droppedItem = JSON.parse(itemJson) as EbomItem;
    if (!mbomItems.find(item => item.id === droppedItem.id)) {
      setMbomItems((prevItems) => [...prevItems, droppedItem]);
    } else {
      alert('Bu parça zaten montaj adımına eklenmiş.');
    }
  }, [mbomItems]);
  const handleRemoveMbomItem = (itemId: string) => {
    setMbomItems((prevItems) => prevItems.filter(item => item.id !== itemId));
  };
  const handleHighlight = (itemId: string) => {
    setHighlightedItemId((prevId) => (prevId === itemId ? null : itemId));
  };
  return (
    <div className="mbom-editor-layout">
      <aside className="mbom-panel left">
        <h3>EBOM Ağacı</h3>
        <ul>
          {dummyEBOM.map(item => (
            <li
              key={item.id}
              onClick={() => handleHighlight(item.id)}
              className={`ebom-item ${highlightedItemId === item.id ? 'highlighted' : ''}`}
              onDragStart={(event) => onDragStart(event, item)}
              draggable
            >
              {item.name}
            </li>
          ))}
        </ul>
        <button
          className="clear-highlight-btn"
          onClick={() => setHighlightedItemId(null)}
        >
          Vurguyu Kaldır
        </button>
      </aside>

      <div className="mbom-center-panel">
        <Canvas camera={{ position: [2, 2, 4], fov: 60 }}>
          <Suspense fallback={null}>
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} intensity={1} />

            <HighlightableBox
              id="ebom-001"
              position={[-1.5, 0, 0]}
              highlightedItemId={highlightedItemId}
            />
            <HighlightableBox
              id="ebom-005"
              position={[1.5, 0, 0]}
              highlightedItemId={highlightedItemId}
            />
            <HighlightableBox
              id="ebom-007"
              position={[1.5, 1.2, 0]}
              highlightedItemId={highlightedItemId}
            />

            <OrbitControls />
          </Suspense>
        </Canvas>
      </div>

      <aside
        className={`mbom-panel right ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDragLeave={onDragLeave}
      >
        <h3>Bu Adıma Ait Malzemeler (MBOM)</h3>
        <ul>
          {mbomItems.length === 0 ? (
            <p style={{ color: '#777', fontSize: '0.9rem' }}>Sol panelden parça sürükleyin...</p>
          ) : (
            mbomItems.map(item => (
              <li key={item.id} className="mbom-item">
                <span>{item.name}</span>
                <button
                  className="mbom-item-remove-btn"
                  onClick={() => handleRemoveMbomItem(item.id)}
                >
                  Kaldır
                </button>
              </li>
            ))
          )}
        </ul>
      </aside>

    </div>
  );
}

export default ModelViewer;

