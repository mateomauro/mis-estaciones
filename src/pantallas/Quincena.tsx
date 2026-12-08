import { ChevronLeft, ChevronRight, FileDown, HandCoins, Share2 } from 'lucide-react'
import { useState } from 'react'
import { inicioDeQuincena, quincenaVecina, resumirQuincena } from '../calculos.ts'
import { useDatos } from '../datos.tsx'
import { horas, hoy, plata, rangoDeFechas } from '../formato.ts'
import { ir } from '../navegacion.ts'
import { nombreCliente, nombreTitular } from '../tiposDeTrabajo.ts'
import { Aviso, Boton, Fila, Pantalla, Tarjeta } from '../ui.tsx'

// Compartir archivos solo anda en celulares y con la app publicada (https).
const puedeCompartir = (() => {
  try {
    return navigator.canShare?.({ files: [new File([''], 'pago.pdf', { type: 'application/pdf' })] }) ?? false
  } catch {
    return false
  }
})()

/** Pago a los empleados por quincena (del 1 al 15 y del 16 a fin de mes). Emi sigue por semana. */
export function PantallaQuincena({ inicio = inicioDeQuincena(hoy()) }: { inicio?: string }) {
  const { trabajos, valores, listo } = useDatos()
  const [generando, setGenerando] = useState(false)
  const quincena = resumirQuincena(inicio, trabajos)
  const titulo = `Quincena ${rangoDeFechas(quincena.inicio, quincena.fin)}`
  const enCurso = hoy() >= quincena.inicio && hoy() <= quincena.fin
  const faltanValores = quincena.pagos.filter((p) => p.faltaValor)

  const pdf = async (compartir: boolean) => {
    setGenerando(true)
    try {
      // La librería del PDF es pesada: se carga recién cuando hace falta.
      const { planillaQuincena } = await import('../planilla.ts')
      await planillaQuincena(quincena, { titular: nombreTitular(valores), cliente: nombreCliente(valores) }, compartir)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) alert('No se pudo armar el PDF. Probá de nuevo.')
    } finally {
      setGenerando(false)
    }
  }

  return (
    <Pantalla titulo={titulo} volver>
      <div className="grid grid-cols-2 gap-2">
        <Boton variante="secundario" icono={ChevronLeft} onClick={() => ir(`/quincena/${quincenaVecina(inicio, -1)}`)}>
          Anterior
        </Boton>
        <Boton variante="secundario" icono={ChevronRight} onClick={() => ir(`/quincena/${quincenaVecina(inicio, 1)}`)}>
          Siguiente
        </Boton>
      </div>

      <Tarjeta
        titulo="Pago a empleados"
        icono={HandCoins}
        derecha={<span className="text-lg font-bold tabular-nums">{plata(quincena.totalPagos)}</span>}
      >
        <p className="-mt-1 text-sm text-texto-suave">
          Cada día por su fecha, en la estación que sea. Día de 10 h: extra desde la hora 10. Emi cobra por semana: no está
          acá.
        </p>
        {enCurso && <Aviso>La quincena todavía no terminó: faltan días por cargar.</Aviso>}
        {!listo ? (
          <p className="text-base text-texto-suave">Cargando…</p>
        ) : quincena.pagos.length === 0 ? (
          <p className="text-base text-texto-suave">En esta quincena no hay días cargados de los empleados.</p>
        ) : (
          <>
            {faltanValores.length > 0 && (
              <Aviso tipo="atencion">
                Falta cargar cuánto le pagás por día a {faltanValores.map((p) => p.nombre).join(', ')}. Cargalo en “Valores y
                precios” y después tocá “Usar los valores de hoy” en la estación.
              </Aviso>
            )}
            {quincena.pagos.map((pago) => (
              <div key={pago.empleadoId}>
                <Fila etiqueta={<span className="font-semibold">{pago.nombre}</span>} valor={plata(pago.total)} />
                <p className="text-sm text-texto-suave">
                  {horas(pago.reparto.simples)} h simples + {horas(pago.reparto.al50 + pago.reparto.al100)} h extras ·{' '}
                  {new Set(pago.dias.map((d) => d.tramo.fecha)).size} días
                </p>
              </div>
            ))}
            <Boton icono={FileDown} onClick={() => pdf(false)} deshabilitado={generando}>
              {generando ? 'Armando…' : 'PDF del pago quincenal'}
            </Boton>
            {puedeCompartir && (
              <Boton variante="secundario" icono={Share2} onClick={() => pdf(true)} deshabilitado={generando}>
                Compartir
              </Boton>
            )}
          </>
        )}
      </Tarjeta>
    </Pantalla>
  )
}
