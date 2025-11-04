import React, { useState } from 'react';
import Modal from 'react-modal';
import CodeVisualizer from './components/CodeVisualizer';
import DiagramGenerator from './components/DiagramGenerator';

Modal.setAppElement('#root');

export default function MainIDE() {
  const [isVizOpen, setVizOpen] = useState(false);
  const [isDiagramOpen, setDiagramOpen] = useState(false);

  return (
    <div className="main-ide-container">
      {/* 你的原有编辑器和功能区可放在这里 */}
      <div style={{ marginTop: 24, display: 'flex', gap: 16 }}>
        <button className="ide-btn" onClick={() => setVizOpen(true)}>
          Visualize Execution
        </button>
        <button className="ide-btn" onClick={() => setDiagramOpen(true)}>
          Generate Diagram
        </button>
      </div>
      <Modal
        isOpen={isVizOpen}
        onRequestClose={() => setVizOpen(false)}
        contentLabel="Code Execution Visualization"
        className="ide-modal"
        overlayClassName="ide-modal-overlay"
      >
        <button className="modal-close-btn" onClick={() => setVizOpen(false)} aria-label="Close">&times;</button>
        <CodeVisualizer />
      </Modal>
      <Modal
        isOpen={isDiagramOpen}
        onRequestClose={() => setDiagramOpen(false)}
        contentLabel="Algorithm Diagram Generator"
        className="ide-modal"
        overlayClassName="ide-modal-overlay"
      >
        <button className="modal-close-btn" onClick={() => setDiagramOpen(false)} aria-label="Close">&times;</button>
        <DiagramGenerator />
      </Modal>
    </div>
  );
} 