'use client';

import { useState } from 'react';

export default function UploadBox() {
  const [name, setName] = useState('Enviar imagem, video ou audio');
  return (
    <label className="dropzone" htmlFor="fileInput">
      <input id="fileInput" type="file" accept="image/*,video/*,audio/*" onChange={(event) => setName(event.target.files?.[0]?.name || 'Enviar imagem, video ou audio')} />
      <strong>{name}</strong>
      <span>Arquivos MP4, MOV, JPG, PNG, WEBP ou WAV</span>
    </label>
  );
}
