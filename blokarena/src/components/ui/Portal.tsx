import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

interface Ctx {
  set: (id: string, node: React.ReactNode) => void;
  remove: (id: string) => void;
}
const PortalCtx = createContext<Ctx | null>(null);

/** Ekranın en üstüne (kaydırma alanlarının dışına) katman basar. */
export function PortalHost({ children }: { children: React.ReactNode }) {
  const [nodes, setNodes] = useState<Record<string, React.ReactNode>>({});
  const set = useCallback((id: string, node: React.ReactNode) => setNodes((n) => ({ ...n, [id]: node })), []);
  const remove = useCallback((id: string) => setNodes((n) => {
    if (!(id in n)) return n;
    const { [id]: _drop, ...rest } = n;
    return rest;
  }), []);
  const ctx = useMemo(() => ({ set, remove }), [set, remove]);
  return (
    <PortalCtx.Provider value={ctx}>
      <View style={{ flex: 1 }}>
        {children}
        {Object.entries(nodes).map(([k, n]) => (
          <React.Fragment key={k}>{n}</React.Fragment>
        ))}
      </View>
    </PortalCtx.Provider>
  );
}

let counter = 0;

export function PortalNode({ children }: { children: React.ReactNode }) {
  const ctx = useContext(PortalCtx);
  const [id] = useState(() => `p${counter++}`);
  useEffect(() => {
    ctx?.set(id, children);
  });
  useEffect(() => () => ctx?.remove(id), [ctx, id]);
  return ctx ? null : <>{children}</>;
}
