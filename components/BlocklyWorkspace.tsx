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

/**
 * Blockly workspace component.
 *
 * Loaded with ssr:false from next/dynamic because Blockly requires the DOM.
 * All Blockly modules are dynamically imported inside useEffect.
 *
 * We intentionally do NOT use forwardRef + useImperativeHandle here.
 * next/dynamic wraps the module in its own HOC and refs attached to that
 * wrapper point at the HOC, not the inner component — making imperative
 * handle methods unreachable from the parent.  Instead:
 *   - generated JS is surfaced via the onCodeChange callback
 *   - workspace reset is triggered by incrementing resetSignal
 */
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
  const [generatedJs, setGeneratedJs] = useState('');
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
  // Fires whenever the parent increments resetSignal (i.e. user clicks Try Again).
  // We skip the initial value of 0 so we don't wipe state on first render.
  useEffect(() => {
    if (resetSignal === 0) return;
    if (!workspaceRef.current || !blocklyRef.current) return;

    loadXml(starterXml, workspaceRef.current, blocklyRef.current);

    try {
      localStorage.removeItem(wsStorageKey);
    } catch {}

    // Immediately report the (now empty) generated code to the parent
    // so its ref is in sync before the change listener fires.
    onCodeChange('');
    setGeneratedJs('');
  }, [resetSignal, starterXml, wsStorageKey, loadXml, onCodeChange]);

  // ── Initialization effect ─────────────────────────────────────────────────
  useEffect(() => {
    let destroyed = false;

    const init = async () => {
      try {
        // All Blockly imports are dynamic — never evaluated on the server.
        const Blockly = await import('blockly');
        const { javascriptGenerator } = await import('blockly/javascript');
        const { toolboxConfig, registerCustomBlocks } = await import(
          '../lib/blockly-config'
        );

        if (destroyed || !containerRef.current) return;

        blocklyRef.current = Blockly;

        // Register our custom "create_list" block (idempotent guard inside).
        registerCustomBlocks(Blockly, javascriptGenerator);

        // Dispose any leftover workspace (hot-reload / strict mode).
        if (workspaceRef.current) {
          try { workspaceRef.current.dispose(); } catch {}
          workspaceRef.current = null;
        }

        // Wipe the container so Blockly starts from a clean DOM node.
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

        // Restore saved XML from localStorage, or load the starter XML.
        const savedXml = (() => {
          try { return localStorage.getItem(wsStorageKey); } catch { return null; }
        })();

        if (savedXml) {
          loadXml(savedXml, workspace, Blockly);
        } else if (starterXml) {
          loadXml(starterXml, workspace, Blockly);
        }

        // Change listener: regenerate JS, notify parent, persist XML.
        workspace.addChangeListener(() => {
          if (destroyed) return;
          try {
            const code: string = javascriptGenerator.workspaceToCode(workspace);
            setGeneratedJs(code);
            onCodeChange(code);

            const xmlDom = (Blockly as any).Xml.workspaceToDom(workspace);
            const xmlText = (Blockly as any).Xml.domToText(xmlDom);
            try { localStorage.setItem(wsStorageKey, xmlText); } catch {}
          } catch (e) {
            console.error('BlocklyWorkspace: change handler error', e);
          }
        });

        // Emit the initial code (may be non-empty if starter XML was loaded).
        try {
          const code = javascriptGenerator.workspaceToCode(workspace);
          setGeneratedJs(code);
          onCodeChange(code);
        } catch {}

        // Force Blockly to re-measure the container after all layout has
        // settled. Without this, the SVG viewBox can be stale when the
        // container's CSS dimensions finalize after inject() returns.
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
    // onCodeChange is intentionally excluded: it's a stable useCallback from
    // the parent and including it would re-initialize Blockly on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId, wsStorageKey, starterXml, loadXml]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-3 h-full">
      {/*
       * The container is ALWAYS in the DOM with real pixel dimensions so
       * Blockly can measure them correctly at inject() time.
       * display:none → offsetWidth/offsetHeight = 0 → Blockly sets all
       * internal SVG viewBox and toolbox hit-regions to 0×0 → clicks miss.
       * We use an absolutely-positioned loading overlay instead.
       */}
      <div className="relative" style={{ height: 500 }}>
        {/* Injection target — always in layout flow, always has real size */}
        <div
          ref={containerRef}
          className="blockly-container rounded-xl border border-gray-200"
          style={{ position: 'absolute', inset: 0, backgroundColor: '#fff' }}
          aria-label="Blockly coding workspace"
        />

        {/* Loading overlay — removed once Blockly is ready */}
        {!isReady && (
          <div
            className="absolute inset-0 flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50"
            style={{ zIndex: 10 }}
          >
            <p className="text-gray-400 text-sm">Loading workspace…</p>
          </div>
        )}
      </div>

      {/* Generated JavaScript preview */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Generated JavaScript
          </span>
          <span className="text-xs text-gray-400">(read-only)</span>
        </div>
        <textarea
          value={generatedJs}
          readOnly
          placeholder="Add blocks above to see the generated JavaScript code here…"
          className="w-full font-mono text-sm bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-700 resize-y focus:outline-none"
          style={{ minHeight: 90, maxHeight: 220 }}
          aria-label="Generated JavaScript code preview"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
