import { useCallback, useMemo, useRef } from 'react';
import { PanResponder, type View } from 'react-native';
import { percentDepuisPage, xyDepuisPage, type BoitePad } from '../lib/faderPad';

export function useFaderPad(
  vertical: boolean,
  disabled: boolean | undefined,
  onPercent: (p: number) => void
) {
  const box = useRef<BoitePad>({ x: 0, y: 0, w: 1, h: 1 });
  const viewRef = useRef<View>(null);
  const onPercentRef = useRef(onPercent);
  onPercentRef.current = onPercent;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const mesurer = useCallback(() => {
    viewRef.current?.measureInWindow((x, y, w, h) => {
      box.current = { x, y, w: Math.max(1, w), h: Math.max(1, h) };
    });
  }, []);

  const appliquer = useCallback(
    (pageX: number, pageY: number) => {
      if (disabledRef.current) return;
      onPercentRef.current(percentDepuisPage(pageX, pageY, box.current, vertical));
    },
    [vertical]
  );

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabledRef.current,
        onStartShouldSetPanResponderCapture: () => !disabledRef.current,
        onMoveShouldSetPanResponder: () => !disabledRef.current,
        onMoveShouldSetPanResponderCapture: () => !disabledRef.current,
        onPanResponderGrant: e => {
          mesurer();
          appliquer(e.nativeEvent.pageX, e.nativeEvent.pageY);
        },
        onPanResponderMove: e => {
          appliquer(e.nativeEvent.pageX, e.nativeEvent.pageY);
        },
        onShouldBlockNativeResponder: () => true,
        onPanResponderTerminationRequest: () => false,
      }),
    [appliquer, mesurer]
  );

  return { viewRef, pan, onLayout: mesurer };
}

export function usePadXy(
  disabled: boolean | undefined,
  onXy: (xPct: number, yPct: number) => void
) {
  const box = useRef<BoitePad>({ x: 0, y: 0, w: 1, h: 1 });
  const viewRef = useRef<View>(null);
  const onXyRef = useRef(onXy);
  onXyRef.current = onXy;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const mesurer = useCallback(() => {
    viewRef.current?.measureInWindow((x, y, w, h) => {
      box.current = { x, y, w: Math.max(1, w), h: Math.max(1, h) };
    });
  }, []);

  const appliquer = useCallback((pageX: number, pageY: number) => {
    if (disabledRef.current) return;
    const { xPct, yPct } = xyDepuisPage(pageX, pageY, box.current);
    onXyRef.current(xPct, yPct);
  }, []);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabledRef.current,
        onStartShouldSetPanResponderCapture: () => !disabledRef.current,
        onMoveShouldSetPanResponder: () => !disabledRef.current,
        onMoveShouldSetPanResponderCapture: () => !disabledRef.current,
        onPanResponderGrant: e => {
          mesurer();
          appliquer(e.nativeEvent.pageX, e.nativeEvent.pageY);
        },
        onPanResponderMove: e => {
          appliquer(e.nativeEvent.pageX, e.nativeEvent.pageY);
        },
        onShouldBlockNativeResponder: () => true,
        onPanResponderTerminationRequest: () => false,
      }),
    [appliquer, mesurer]
  );

  return { viewRef, pan, onLayout: mesurer };
}
