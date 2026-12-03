import { useEffect } from 'react';
import { maxVisibleSeconds, minVisitSeconds } from './events';

const heartbeatMs = 30_000;
const clickDelayMs = 1_000;

export default function useVisitTelemetry() {
  useEffect(() => {
    if (!import.meta.env.PROD || navigator.globalPrivacyControl || navigator.doNotTrack === '1') {
      return undefined;
    }

    let visibleSince = document.hidden ? null : performance.now();
    let visibleMs = 0;
    let receipt;
    let lastSent;
    let pending = false;
    let queued = false;
    let stopped = false;
    let timer;
    const interactions = new Set();

    async function flush() {
      if (stopped) return;
      if (pending) {
        queued = true;
        return;
      }

      const runningMs = visibleSince === null ? 0 : performance.now() - visibleSince;
      const visibleSeconds = Math.min(maxVisibleSeconds, Math.floor((visibleMs + runningMs) / 1000));
      if (visibleSeconds < minVisitSeconds && !interactions.size) return;

      if (lastSent?.visibleSeconds === visibleSeconds &&
          lastSent.interactions.length === interactions.size) return;

      const snapshot = { visibleSeconds, interactions: [...interactions] };
      pending = true;
      try {
        const response = await fetch('/api/telemetria', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...snapshot, receipt }),
          credentials: 'omit',
          keepalive: true,
        });
        if (response.status === 204 || (response.status >= 400 && response.status < 500)) {
          stopped = true;
          return;
        }
        if (!response.ok) {
          if (!receipt) stopped = true;
          return;
        }
        if (!receipt) {
          const result = await response.json();
          receipt = result.receipt;
          if (typeof receipt !== 'string') stopped = true;
        }
        lastSent = snapshot;
      } catch {
        if (!receipt) stopped = true;
      } finally {
        pending = false;
        if (queued) {
          queued = false;
          void flush();
        }
      }
    }

    function pause() {
      if (visibleSince === null) return;
      visibleMs += performance.now() - visibleSince;
      visibleSince = null;
      window.clearTimeout(timer);
      void flush();
    }

    function resume() {
      if (!document.hidden && visibleSince === null) visibleSince = performance.now();
    }

    function handleVisibility() {
      if (document.hidden) pause();
      else resume();
    }

    function handleClick(event) {
      if (stopped || !event.isTrusted || !(event.target instanceof Element)) return;
      if (event.type === 'auxclick' && event.button !== 1) return;
      const selector = event.type === 'auxclick' ? 'a[data-telemetry]' : '[data-telemetry]';
      const action = event.target.closest(selector)?.dataset.telemetry;
      if (!action || interactions.has(action)) return;
      interactions.add(action);

      window.clearTimeout(timer);
      timer = window.setTimeout(flush, clickDelayMs);
    }

    const heartbeat = window.setInterval(() => {
      if (visibleSince !== null) void flush();
    }, heartbeatMs);

    document.addEventListener('click', handleClick, true);
    document.addEventListener('auxclick', handleClick, true);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearInterval(heartbeat);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('auxclick', handleClick, true);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', resume);
    };
  }, []);
}
