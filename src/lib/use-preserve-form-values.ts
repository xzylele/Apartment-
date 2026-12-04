"use client";

import { useCallback, useEffect, useRef, type FormEvent } from "react";

type ActionState = { error?: string; success?: string };
type FieldSnapshot = { name: string; occurrence: number; value: string; checked?: boolean };

export function usePreserveFormValues(state: ActionState) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const snapshot = useRef<FieldSnapshot[]>([]);

  // Callback ref + memoized handler so callers never read a ref object during render.
  const attach = useCallback((node: HTMLFormElement | null) => { formRef.current = node; }, []);

  const capture = useCallback((event: FormEvent<HTMLFormElement>) => {
    formRef.current = event.currentTarget;
    const occurrences = new Map<string, number>();
    snapshot.current = Array.from(event.currentTarget.elements).flatMap((element) => {
      if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) || !element.name || element instanceof HTMLInputElement && element.type === "file") return [];
      const occurrence = occurrences.get(element.name) ?? 0;
      occurrences.set(element.name, occurrence + 1);
      return [{ name: element.name, occurrence, value: element.value, checked: element instanceof HTMLInputElement && ["checkbox", "radio"].includes(element.type) ? element.checked : undefined }];
    });
  }, []);

  useEffect(() => {
    if (state.success) { snapshot.current = []; return; }
    if (!state.error || !formRef.current || !snapshot.current.length) return;
    const grouped = new Map<string, Array<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>>();
    Array.from(formRef.current.elements).forEach((element) => {
      if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) || !element.name) return;
      grouped.set(element.name, [...(grouped.get(element.name) ?? []), element]);
    });
    snapshot.current.forEach((field) => { const element = grouped.get(field.name)?.[field.occurrence]; if (!element) return; element.value = field.value; if (element instanceof HTMLInputElement && field.checked !== undefined) element.checked = field.checked; });
  }, [state.error, state.success]);

  return { attach, capture };
}
