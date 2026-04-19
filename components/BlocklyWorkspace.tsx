'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface BlocklyWorkspaceProps {
  exerciseId: string;
  starterXml: string;
  uid: string;
  /** Called on every workspace change with the freshly-generated JS string. */
  onCodeChange: (code: string) => void;
  /**
   * Increment this number from the parent to trigger a workspace reset.
   * 0 is the initial value and is ignored (no reset on first render).
   */
  resetSignal: number;
}

export default function BlocklyWorkspace({
  exerciseId,
  starterXml,
  uid,
  onCodeChange,
  resetSignal,
}: BlocklyWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<any>(null);
  const blocklyRef = useRef<any>(null);
  const [isReady, setIsReady] = useState(false);

  const wsStorageKey = `codereps_ws_${uid}_${exerciseId}`;

  /** Load an XML string into the workspace; clears it on any error. */
  const loadXml = useCallback((xmlText: string, workspace: any, Blockly: any) => {
    if (!xmlText) {
      workspace.clear();
      return;
    }
    try {
      const dom = Blockly.Xml.textToDom(xmlText);
      workspace.clear();
      Blockly.Xml.domToWorkspace(dom, workspace);
    } catch (e) {
      console.warn('BlocklyWorkspace: failed to load XML, clearing workspace.', e);
      workspace.clear();
    }
  }, []);

  // ── Reset effect ──────────────────────────────────────────────────────────
  // Fires when the parent increments resetSignal. Skips the initial 0.
  useEffect(() => {
    if (resetSignal === 0) return;
    if (!workspaceRef.current || !blocklyRef.current) return;

    loadXml(starterXml, workspaceRef.current, blocklyRef.current);

    try {
      localStorage.removeItem(wsStorageKey);
    } catch {}

    onCodeChange('');
  }, [resetSignal, starterXml, wsStorageKey, loadXml, onCodeChange]);

  // ── Initialization effect ─────────────────────────────────────────────────
  useEffect(() => {
    let destroyed = false;

    const init = async () => {
      try {
        const Blockly = await import('blockly');
        const { javascriptGenerator } = await import('blockly/javascript');
        const { toolboxConfig, registerCustomBlocks } = await import(
          '../lib/blockly-config'
        );

        if (destroyed || !containerRef.current) return;

        blocklyRef.current = Blockly;

        registerCustomBlocks(Blockly, javascriptGenerator);

        if (workspaceRef.current) {
          try { workspaceRef.current.dispose(); } catch {}
          workspaceRef.current = null;
        }

        containerRef.current.innerHTML = '';

        const workspace = (Blockly as any).inject(containerRef.current, {
          toolbox: toolboxConfig,
          renderer: 'zelos',
          scrollbars: true,
          trashcan: true,
          zoom: {
            controls: true,
            wheel: true,
            startScale: 1.0,
            maxScale: 3,
            minScale: 0.3,
            scaleSpeed: 1.2,
          },
          grid: {
            spacing: 20,
            length: 3,
            colour: '#f5f5f5',
            snap: true,
          },
          move: { scrollbars: true, drag: true, wheel: false },
        });

        if (destroyed) {
          workspace.dispose();
          return;
        }

        workspaceRef.current = workspace;

        const savedXml = (() => {
          try { return localStorage.getItem(wsStorageKey); } catch { return null; }
        })();

        if (savedXml) {
          loadXml(savedXml, workspace, Blockly);
        } else if (starterXml) {
          loadXml(starterXml, workspace, Blockly);
        }

        workspace.addChangeListener(() => {
          if (destroyed) return;
          try {
            const code: string = javascriptGenerator.workspaceToCode(workspace);
            onCodeChange(code);

            const xmlDom = (Blockly as any).Xml.workspaceToDom(workspace);
            const xmlText = (Blockly as any).Xml.domToText(xmlDom);
            try { localStorage.setItem(wsStorageKey, xmlText); } catch {}
          } catch (e) {
            console.error('BlocklyWorkspace: change handler error', e);
          }
        });

        try {
          const code = javascriptGenerator.workspaceToCode(workspace);
          onCodeChange(code);
        } catch {}

        try { (Blockly as any).svgResize(workspace); } catch {}

        setIsReady(true);
      } catch (e) {
        console.error('BlocklyWorkspace: init failed', e);
      }
    };

    init();

    return () => {
      destroyed = true;
      if (workspaceRef.current) {
        try { workspaceRef.current.dispose(); } catch {}
        workspaceRef.current = null;
      }
    };
    // onCodeChange excluded intentionally — stable useCallback from parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId, wsStorageKey, starterXml, loadXml]);

  // ── Render ────────────────────────────────────────────────────────────────
  // The container fills its parent via h-full. The parent (main panel) must
  // have a defined height for this to work.
  return (
    <div className="relative h-full min-h-[400px] rounded-xl border border-gray-200 overflow-hidden">
      {/* Injection target — absolute so Blockly gets real pixel dimensions */}
      <div
        ref={containerRef}
        className="blockly-container"
        style={{ position: 'absolute', inset: 0, backgroundColor: '#fff' }}
        aria-label="Blockly coding workspace"
      />

      {/* Loading overlay — removed once Blockly is ready */}
      {!isReady && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-gray-50"
          style={{ zIndex: 10 }}
        >
          <p className="text-gray-400 text-sm">Loading workspace…</p>
        </div>
      )}
    </div>
  );
}
