import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

describe('Phase 0 setup', () => {
  it('contains all 23 city GLB assets under 6 MB total', () => {
    const cityDir = path.resolve(process.cwd(), 'public/models/city')
    const expected = [
      'comercial/escritorio.glb',
      'residencial/predio_alto.glb',
      'residencial/predio_apartamentos.glb',
      'publicos/bombeiros.glb',
      'publicos/hospital.glb',
      'veiculos/caminhao_bombeiros.glb',
      'veiculos/ambulancia.glb',
      'veiculos/carro.glb',
      'veiculos/onibus.glb',
      'ruas/asfalto_reta.glb',
      'ruas/asfalto_curva.glb',
      'ruas/asfalto_cruzamento.glb',
      'ruas/asfalto_t.glb',
      'ruas/calcada.glb',
      'ruas/praca.glb',
      'ruas/estacionamento.glb',
      'terreno/grama.glb',
      'vegetacao/ipe_amarelo.glb',
      'vegetacao/arbustos.glb',
      'mobiliario/hidrante.glb',
      'mobiliario/poste_luz.glb',
      'mobiliario/semaforo.glb',
      'mobiliario/ponto_onibus.glb',
    ]

    let totalBytes = 0
    for (const rel of expected) {
      const full = path.join(cityDir, rel)
      expect(fs.existsSync(full), `Missing ${rel}`).toBe(true)
      totalBytes += fs.statSync(full).size
    }
    expect(totalBytes).toBeLessThan(6 * 1024 * 1024)
  })
})
