import { useState, useEffect, useMemo } from 'react'

// Importación de Sidebar
import Sidebar from '../components/Sidebar'

// Importación del servicio externo de órdenes
import {
  obtenerOrdenes,
  actualizarEstatusOrden,
} from '../services/ordenesService'

// Importación de íconos
import {
  Search,
  Eye,
  RefreshCw,
  Car,
  User,
  Image as ImageIcon,
  X,
} from 'lucide-react'

// Catálogo de estatus operativos del taller
const ESTATUS_OPCIONES = [
  'Pendiente',
  'En diagnóstico',
  'En reparación',
  'Listo para entrega',
  'Entregado',
  'Cancelado',
]

// Clases visuales por estatus
const ESTILOS_ESTATUS = {
  Pendiente: 'bg-sky-100 text-sky-800 border-sky-200',
  'En diagnóstico': 'bg-amber-100 text-amber-800 border-amber-200',
  'En reparación': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Listo para entrega': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Entregado: 'bg-slate-200 text-slate-800 border-slate-300',
  Cancelado: 'bg-rose-100 text-rose-800 border-rose-200',
}

export default function OrdenesServicio({
  vistaActiva = 'ordenes',
  onCambiarVista = () => {},
}) {
  // 1. Datos de órdenes y estado de carga/error
  const [ordenes, setOrdenes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  // 2. Filtros y búsqueda
  const [filtroEstatus, setFiltroEstatus] = useState('Todos')
  const [busqueda, setBusqueda] = useState('')

  // 3. Modal de detalle y control de actualización por fila
  const [ordenSeleccionada, setOrdenSeleccionada] = useState(null)
  const [actualizandoId, setActualizandoId] = useState(null)

  // Función principal para cargar órdenes desde el servicio
  const cargarDatos = async () => {
    setCargando(true)
    setError(null)

    try {
      const data = await obtenerOrdenes()
      setOrdenes(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err?.message || 'No se pudieron cargar las órdenes de servicio.')
    } finally {
      setCargando(false)
    }
  }

  // Carga inicial al montar la vista
  useEffect(() => {
    cargarDatos()
  }, [])

  // Actualiza el estatus de una orden y sincroniza estado local y modal
  const handleCambioEstatus = async (idOrden, nuevoEstatus) => {
    setActualizandoId(idOrden)
    setError(null)

    try {
      await actualizarEstatusOrden(idOrden, nuevoEstatus)

      setOrdenes((prev) =>
        prev.map((orden) =>
          orden.id_orden === idOrden
            ? { ...orden, estatus_orden: nuevoEstatus }
            : orden
        )
      )

      setOrdenSeleccionada((prev) =>
        prev && prev.id_orden === idOrden
          ? { ...prev, estatus_orden: nuevoEstatus }
          : prev
      )
    } catch (err) {
      setError(err?.message || 'No se pudo actualizar el estatus de la orden.')
    } finally {
      setActualizandoId(null)
    }
  }

  // Filtra órdenes por estatus y texto de búsqueda
  const ordenesFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase()

    return ordenes.filter((orden) => {
      const estatusActual = orden.estatus_orden || 'Pendiente'
      const coincideEstatus =
        filtroEstatus === 'Todos' || estatusActual === filtroEstatus

      if (!coincideEstatus) return false
      if (!termino) return true

      const folio = String(orden.folio ?? orden.id_orden ?? '').toLowerCase()
      const clienteNombre = String(
        orden.clientes?.nombre_empresa_o_cliente ?? ''
      ).toLowerCase()
      const tipoCliente = String(
        orden.clientes?.tipo_cliente ?? ''
      ).toLowerCase()
      const vehiculoTexto = [
        orden.vehiculos?.marca,
        orden.vehiculos?.tipo,
        orden.vehiculos?.modelo,
        orden.vehiculos?.placas,
        orden.vehiculos?.num_economico,
        orden.vehiculos?.vin_serie,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return (
        folio.includes(termino) ||
        clienteNombre.includes(termino) ||
        tipoCliente.includes(termino) ||
        vehiculoTexto.includes(termino)
      )
    })
  }, [ordenes, filtroEstatus, busqueda])

  // Helpers de lectura y formato para evidencias, conceptos y totales
  const obtenerEvidencias = (orden) => {
    if (!orden || !Array.isArray(orden.evidencias_orden)) return []
    return orden.evidencias_orden.filter((item) => Boolean(item?.url_foto))
  }

  const obtenerConceptos = (orden) => {
    if (!orden || !Array.isArray(orden.detalle_orden_precios)) return []
    return orden.detalle_orden_precios
  }

  const calcularSubtotalConcepto = (concepto) => {
    if (concepto?.subtotal !== undefined && concepto?.subtotal !== null) {
      const sub = Number(concepto.subtotal)
      if (!Number.isNaN(sub)) return sub
    }
    const cantidad = Number(concepto?.cantidad ?? 1)
    const precio = Number(concepto?.precio_cobrado ?? 0)
    const calculado = cantidad * precio
    return Number.isNaN(calculado) ? 0 : calculado
  }

  const calcularTotalOrden = (orden) => {
    const conceptos = obtenerConceptos(orden)
    return conceptos.reduce(
      (acc, concepto) => acc + calcularSubtotalConcepto(concepto),
      0
    )
  }

  const formatearMoneda = (monto) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(Number(monto) || 0)

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#F4F6F8] text-slate-900">
      {/* 1. Menú Lateral */}
      <Sidebar vistaActiva={vistaActiva} onCambiarVista={onCambiarVista} />

      {/* 2. Área de Trabajo Principal */}
      <main className="flex-1 p-4 md:p-8 space-y-6 overflow-y-auto w-full">
        {/* Encabezado Superior */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-800">
              Órdenes de Servicio
            </h1>
            <p className="text-sm text-slate-600">
              Consulta el avance del taller, filtra por estatus, actualiza estados y revisa evidencias.
            </p>
          </div>

          <button
            type="button"
            onClick={cargarDatos}
            disabled={cargando}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>

        {/* Barra de Búsqueda y Filtros por Estatus */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por folio, cliente, placa, vehículo o No. económico..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {['Todos', ...ESTATUS_OPCIONES].map((estatus) => {
              const activo = filtroEstatus === estatus
              return (
                <button
                  key={estatus}
                  type="button"
                  onClick={() => setFiltroEstatus(estatus)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    activo
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {estatus}
                </button>
              )
            })}
          </div>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* Listado de Órdenes */}
        {cargando ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
            Cargando órdenes de servicio...
          </div>
        ) : ordenesFiltradas.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-700">
              No se encontraron órdenes con los filtros actuales.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Prueba limpiando la búsqueda o seleccionando otro estatus.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Folio</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Vehículo</th>
                    <th className="px-4 py-3">Estatus</th>
                    <th className="px-4 py-3">Evidencias</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {ordenesFiltradas.map((orden) => {
                    const idOrden = orden.id_orden
                    const estatusActual = orden.estatus_orden || 'Pendiente'
                    const fotos = obtenerEvidencias(orden)
                    const estiloBadge =
                      ESTILOS_ESTATUS[estatusActual] ||
                      'bg-slate-100 text-slate-800 border-slate-200'

                    return (
                      <tr key={idOrden} className="hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900">
                          #{orden.folio ?? idOrden}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-900">
                            {orden.clientes?.nombre_empresa_o_cliente ||
                              'Cliente sin nombre'}
                          </div>
                          {orden.clientes?.tipo_cliente && (
                            <span className="mt-0.5 inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {orden.clientes.tipo_cliente}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-900">
                            {[
                              orden.vehiculos?.marca,
                              orden.vehiculos?.tipo,
                              orden.vehiculos?.modelo,
                            ]
                              .filter(Boolean)
                              .join(' ') || 'Vehículo no especificado'}
                          </div>
                          <div className="text-xs text-slate-500">
                            Placas: {orden.vehiculos?.placas || 'S/P'}
                            {orden.vehiculos?.num_economico
                              ? ` · Econ: ${orden.vehiculos.num_economico}`
                              : ''}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          <select
                            aria-label={`Estatus de orden ${orden.folio ?? idOrden}`}
                            value={estatusActual}
                            disabled={actualizandoId === idOrden}
                            onChange={(e) =>
                              handleCambioEstatus(idOrden, e.target.value)
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600/30 disabled:opacity-60 ${estiloBadge}`}
                          >
                            {ESTATUS_OPCIONES.map((op) => (
                              <option
                                key={op}
                                value={op}
                                className="bg-white text-slate-900"
                              >
                                {op}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                            <ImageIcon className="h-3.5 w-3.5" />
                            {fotos.length}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-900">
                          {formatearMoneda(calcularTotalOrden(orden))}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setOrdenSeleccionada(orden)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ver detalle
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal de Detalle y Evidencias */}
        {ordenSeleccionada && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
            onClick={() => setOrdenSeleccionada(null)}
          >
            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Detalle de Orden
                  </span>
                  <h2 className="text-xl font-bold text-slate-900">
                    Folio #{ordenSeleccionada.folio ?? ordenSeleccionada.id_orden}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setOrdenSeleccionada(null)}
                  aria-label="Cerrar modal"
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Datos de Cliente y Vehículo */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <User className="h-4 w-4 text-slate-700" />
                    Cliente
                  </div>
                  <p className="font-semibold text-slate-900">
                    {ordenSeleccionada.clientes?.nombre_empresa_o_cliente ||
                      'Cliente sin nombre'}
                  </p>
                  <p className="text-xs text-slate-600">
                    Tipo:{' '}
                    {ordenSeleccionada.clientes?.tipo_cliente ||
                      'No especificado'}
                  </p>
                  {ordenSeleccionada.clientes?.telefono_whatsapp && (
                    <p className="text-xs text-slate-600">
                      WhatsApp: {ordenSeleccionada.clientes.telefono_whatsapp}
                    </p>
                  )}
                  {ordenSeleccionada.clientes?.correo && (
                    <p className="text-xs text-slate-600">
                      Correo: {ordenSeleccionada.clientes.correo}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Car className="h-4 w-4 text-slate-700" />
                    Vehículo
                  </div>
                  <p className="font-semibold text-slate-900">
                    {[
                      ordenSeleccionada.vehiculos?.marca,
                      ordenSeleccionada.vehiculos?.tipo,
                      ordenSeleccionada.vehiculos?.modelo,
                    ]
                      .filter(Boolean)
                      .join(' ') || 'Vehículo no especificado'}
                  </p>
                  <p className="text-xs text-slate-600">
                    Placas: {ordenSeleccionada.vehiculos?.placas || 'S/P'}
                  </p>
                  {ordenSeleccionada.vehiculos?.num_economico && (
                    <p className="text-xs text-slate-600">
                      No. económico: {ordenSeleccionada.vehiculos.num_economico}
                    </p>
                  )}
                  {ordenSeleccionada.vehiculos?.vin_serie && (
                    <p className="text-xs text-slate-600">
                      VIN / Serie: {ordenSeleccionada.vehiculos.vin_serie}
                    </p>
                  )}
                </div>
              </div>

              {/* Conceptos y Precios */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Conceptos y Precios
                </h3>
                {obtenerConceptos(ordenSeleccionada).length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                    No hay conceptos registrados en esta orden.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                          <th className="px-3 py-2 text-left">Concepto</th>
                          <th className="px-3 py-2 text-right">Cant.</th>
                          <th className="px-3 py-2 text-right">P. Unitario</th>
                          <th className="px-3 py-2 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {obtenerConceptos(ordenSeleccionada).map(
                          (concepto, idx) => {
                            const cant = Number(concepto.cantidad ?? 1)
                            const unit = Number(concepto.precio_cobrado ?? 0)
                            const sub = calcularSubtotalConcepto(concepto)

                            return (
                              <tr key={concepto.id_detalle ?? idx}>
                                <td className="px-3 py-2 text-slate-800">
                                  {concepto.descripcion_item ||
                                    'Servicio / Refacción'}
                                </td>
                                <td className="px-3 py-2 text-right text-slate-600">
                                  {cant}
                                </td>
                                <td className="px-3 py-2 text-right text-slate-600">
                                  {formatearMoneda(unit)}
                                </td>
                                <td className="px-3 py-2 text-right font-medium text-slate-900">
                                  {formatearMoneda(sub)}
                                </td>
                              </tr>
                            )
                          }
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <span className="text-sm font-medium text-slate-600">
                    Total estimado:
                  </span>
                  <span className="text-lg font-bold text-slate-900">
                    {formatearMoneda(calcularTotalOrden(ordenSeleccionada))}
                  </span>
                </div>
              </div>

              {/* Galería de Evidencias */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Evidencias Fotográficas (
                  {obtenerEvidencias(ordenSeleccionada).length})
                </h3>

                {obtenerEvidencias(ordenSeleccionada).length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                    Esta orden no tiene fotografías adjuntas.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {obtenerEvidencias(ordenSeleccionada).map(
                      (evidencia, idx) => (
                        <a
                          key={evidencia.id ?? idx}
                          href={evidencia.url_foto}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                        >
                          <img
                            src={evidencia.url_foto}
                            alt={
                              evidencia.etiqueta ||
                              `Evidencia ${idx + 1} de orden ${
                                ordenSeleccionada.folio ??
                                ordenSeleccionada.id_orden
                              }`
                            }
                            className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                          />
                          {evidencia.etiqueta && (
                            <span className="absolute bottom-2 left-2 rounded bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
                              {evidencia.etiqueta}
                            </span>
                          )}
                        </a>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setOrdenSeleccionada(null)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}