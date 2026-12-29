// El orden de "Hoy": lo que vence, la prioridad del día, repasos, lo que viene pronto y, al final, seguir los cursos.
export const ordenar = (pendientes) => [...pendientes].sort((a, b) => a.orden - b.orden || (a.dias ?? 0) - (b.dias ?? 0));
