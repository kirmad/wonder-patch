window.PatchSearchWords = text => String(text || '').split(/[^\p{L}\p{N}'’]+/u)
  .map(w => w.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').replace(/ph/g, 'f').replace(/wh/g, 'w').replace(/ck|c(?![eiyh])|q/g, 'k').replace(/^g(?=i)/, 'j').replace(/(.)\1+/g, '$1'))
  .filter(Boolean);
