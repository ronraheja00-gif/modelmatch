// Shared by the browser and the server.
/** Memory left for a model after the system takes its share. Null when unknown. */
export function laptopMemory({ ram, gpu }) {
  const ramGB = Number(ram) || null;
  const usableRam = ramGB ? ramGB - Math.max(3, ramGB * 0.25) : null;
  const vram = /^nvidia-(\d+)$/.exec(gpu ?? '');
  return { usableRam, usableGpu: vram ? Number(vram[1]) * 0.9 : gpu === 'apple' ? usableRam : null };
}
