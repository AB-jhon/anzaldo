import { useState, useEffect, useMemo } from "react";

// Importación de Sidebar
import Sidebar from "../components/Sidebar";

// Importación del servicio externo de vehículos
import {
  obtenerVehiculos,
  obtenerOrdenesPorVehiculo,
  actualizarVehiculo,
} from "../services/vehiculosService";

// Importación de íconos
import {
  Search,
  Eye,
  RefreshCw,
  Car,
  User,
  X,
  Pencil,
} from "lucide-react";

// Opciones fijas para el filtro por tipo de cliente
const FILTROS_TIPO = [
  { id: "todos", label: "Todos" },
  { id: "Flotilla", label: "Flotilla" },
  { id: "Particular", label: "Particular" },
];

export default function VehiculosFlotillas({
  perfil,
  onLogout,
  vistaActiva = "vehiculos",
  onCambiarVista = () => {},
}) {
  // 1. Estado para guardar la lista que viene de Supabase
  const [vehiculos, setVehiculos] = useState([]);

  // 2. Estados de carga y error
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // 3. Estados de búsqueda y filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todos");

  // 4. Estado para el modal de detalle / historial del vehículo
  const [vehiculoSeleccionado, setVehiculoSeleccionado] = useState(null);

  // 5. Estados del historial cargado bajo demanda en el modal
  const [ordenesVehiculo, setOrdenesVehiculo] = useState([]);
  const [cargandoOrdenes, setCargandoOrdenes] = useState(false);
  const [errorOrdenes, setErrorOrdenes] = useState(null);

  // 6. Estados para editar datos del vehículo en el modal
  const [editando, setEditando] = useState(false);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [formEdicion, setFormEdicion] = useState({
    placas: "",
    marca: "",
    tipo: "",
    modelo: "",
    num_economico: "",
  });

  // Cargar vehículos desde Supabase
  const cargarVehiculos = async () => {
    setCargando(true);
    setError(null);

    try {
      const data = await obtenerVehiculos();
      setVehiculos(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Error al cargar los vehículos.");
    } finally {
      setCargando(false);
    }
  };

  // Carga inicial al montar el componente
  useEffect(() => {
    cargarVehiculos();
  }, []);

  // Abrir modal y cargar el historial de órdenes bajo demanda
  const handleAbrirDetalle = async (vehiculo) => {
    setVehiculoSeleccionado(vehiculo);
    setOrdenesVehiculo([]);
    setErrorOrdenes(null);
    setEditando(false);
    setCargandoOrdenes(true);

    try {
      const historial = await obtenerOrdenesPorVehiculo(vehiculo.vin_serie);
      setOrdenesVehiculo(Array.isArray(historial) ? historial : []);
    } catch (err) {
      setErrorOrdenes(err.message || "Error al cargar el historial de órdenes.");
    } finally {
      setCargandoOrdenes(false);
    }
  };

  // Cerrar modal y limpiar estados del historial
  const handleCerrarDetalle = () => {
    setVehiculoSeleccionado(null);
    setOrdenesVehiculo([]);
    setErrorOrdenes(null);
    setEditando(false);
  };

  const handleIniciarEdicion = () => {
    if (!vehiculoSeleccionado) return;
    setFormEdicion({
      placas: vehiculoSeleccionado.placas || "",
      marca: vehiculoSeleccionado.marca || "",
      tipo: vehiculoSeleccionado.tipo || "",
      modelo: vehiculoSeleccionado.modelo || "",
      num_economico: vehiculoSeleccionado.num_economico || "",
    });
    setEditando(true);
  };

  const handleCancelarEdicion = () => {
    setEditando(false);
  };

  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    if (!vehiculoSeleccionado) return;

    setGuardandoEdicion(true);
    try {
      const actualizado = await actualizarVehiculo(
        vehiculoSeleccionado.vin_serie,
        {
          placas: formEdicion.placas.trim(),
          marca: formEdicion.marca.trim(),
          tipo: formEdicion.tipo.trim(),
          modelo: formEdicion.modelo.trim(),
          num_economico: formEdicion.num_economico.trim() || null,
        }
      );

      const vehiculoActualizado = { ...vehiculoSeleccionado, ...actualizado };
      setVehiculoSeleccionado(vehiculoActualizado);
      setVehiculos((prev) =>
        prev.map((v) =>
          v.vin_serie === vehiculoSeleccionado.vin_serie
            ? vehiculoActualizado
            : v
        )
      );
      setEditando(false);
    } catch (err) {
      alert("Error al actualizar el vehículo: " + err.message);
    } finally {
      setGuardandoEdicion(false);
    }
  };

  // Filtrado por tipo de cliente y término de búsqueda
  const vehiculosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return vehiculos.filter((vehiculo) => {
      const tipoCliente = vehiculo.clientes?.tipo_cliente || "";

      // Filtro por tipo (Todos / Flotilla / Particular)
      const coincideTipo =
        filtroTipo === "todos" ||
        tipoCliente.toLowerCase() === filtroTipo.toLowerCase();

      if (!coincideTipo) return false;

      // Si no hay búsqueda escrita, pasa el filtro
      if (!termino) return true;

      // Campos donde se busca coincidencia
      const campos = [
        vehiculo.vin_serie,
        vehiculo.placas,
        vehiculo.num_economico,
        vehiculo.marca,
        vehiculo.tipo,
        vehiculo.modelo,
        vehiculo.clientes?.nombre_empresa_o_cliente,
      ];

      return campos.some((campo) =>
        String(campo || "")
          .toLowerCase()
          .includes(termino)
      );
    });
  }, [vehiculos, busqueda, filtroTipo]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row overflow-x-hidden">
      {/* Menú lateral */}
      <Sidebar
        perfil={perfil}
        onLogout={onLogout}
        vistaActiva={vistaActiva}
        onCambiarVista={onCambiarVista}
      />

      {/* Contenido principal */}
      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 overflow-y-auto overflow-x-hidden">
        {/* Encabezado */}
        <div className="min-w-0 bg-white rounded-xl border border-slate-200 p-5 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Vehículos y Flotillas
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Consulta las unidades registradas, su cliente asignado y su
              historial de órdenes de servicio.
            </p>
          </div>

          <button
            type="button"
            onClick={cargarVehiculos}
            disabled={cargando}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition shrink-0 whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${cargando ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>

        {/* Barra de búsqueda y filtros */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 shadow-sm space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por placas, VIN, No. económico, marca, modelo o cliente..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTROS_TIPO.map((filtro) => {
              const activo = filtroTipo === filtro.id;
              return (
                <button
                  key={filtro.id}
                  type="button"
                  onClick={() => setFiltroTipo(filtro.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                    activo
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {filtro.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Estado de error */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Tabla de vehículos */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {cargando ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Cargando vehículos...
            </div>
          ) : vehiculosFiltrados.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No se encontraron vehículos con los filtros actuales.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Vehículo</th>
                    <th className="py-3.5 px-4">Placas</th>
                    <th className="py-3.5 px-4">Vin_Serie</th>
                    <th className="py-3.5 px-4">Cliente</th>
                    <th className="py-3.5 px-4 text-center">Órdenes</th>
                    <th className="py-3.5 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {vehiculosFiltrados.map((vehiculo) => {
                    const totalOrdenes = vehiculo.ordenes_servicio?.length || 0;
                    const tipoCliente = vehiculo.clientes?.tipo_cliente || "Sin tipo";

                    return (
                      <tr
                        key={vehiculo.vin_serie}
                        className="hover:bg-slate-50/80 transition"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                              <Car className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {vehiculo.marca} {vehiculo.tipo} {vehiculo.modelo}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-800">
                            {vehiculo.placas || "Sin placas"}
                          </p>
                          {vehiculo.num_economico && (
                            <p className="text-xs text-slate-500">
                              Econ.: {vehiculo.num_economico}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                          {vehiculo.vin_serie}
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-900">
                            {vehiculo.clientes?.nombre_empresa_o_cliente ||
                              "Sin cliente"}
                          </p>
                          <span className="inline-block mt-1 px-2 py-0.5 text-[11px] rounded border border-slate-200 bg-slate-50 text-slate-600">
                            {tipoCliente}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                            {totalOrdenes}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleAbrirDetalle(vehiculo)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Ver detalle
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Modal de detalle e historial de órdenes */}
      {vehiculoSeleccionado && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl overflow-hidden">
            {/* Header del modal */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {vehiculoSeleccionado.marca} {vehiculoSeleccionado.tipo}{" "}
                  {vehiculoSeleccionado.modelo}
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  VIN: {vehiculoSeleccionado.vin_serie}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCerrarDetalle}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cuerpo del modal */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Datos del vehículo y cliente */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-slate-500 uppercase font-semibold">
                    Datos del vehículo
                  </p>
                  {!editando && (
                    <button
                      type="button"
                      onClick={handleIniciarEdicion}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar datos
                    </button>
                  )}
                </div>

                {editando ? (
                  <form onSubmit={handleGuardarEdicion} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Marca
                        </label>
                        <input
                          type="text"
                          value={formEdicion.marca}
                          onChange={(e) =>
                            setFormEdicion({ ...formEdicion, marca: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Tipo
                        </label>
                        <input
                          type="text"
                          value={formEdicion.tipo}
                          onChange={(e) =>
                            setFormEdicion({ ...formEdicion, tipo: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Modelo / Año
                        </label>
                        <input
                          type="text"
                          value={formEdicion.modelo}
                          onChange={(e) =>
                            setFormEdicion({ ...formEdicion, modelo: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Placas
                        </label>
                        <input
                          type="text"
                          value={formEdicion.placas}
                          onChange={(e) =>
                            setFormEdicion({ ...formEdicion, placas: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-500 mb-1">
                          No. Económico
                        </label>
                        <input
                          type="text"
                          value={formEdicion.num_economico}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              num_economico: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleCancelarEdicion}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={guardandoEdicion}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-60"
                      >
                        {guardandoEdicion ? "Guardando..." : "Guardar cambios"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-semibold">
                        Placas
                      </p>
                      <p className="text-slate-900 font-medium">
                        {vehiculoSeleccionado.placas || "Sin placas"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-semibold">
                        No. Económico
                      </p>
                      <p className="text-slate-900 font-medium">
                        {vehiculoSeleccionado.num_economico || "N/A"}
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-3 mt-3 border-t border-slate-200 flex items-start gap-2.5">
                  <User className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-semibold">
                      Cliente / Propietario
                    </p>
                    <p className="text-slate-900 font-medium">
                      {vehiculoSeleccionado.clientes?.nombre_empresa_o_cliente ||
                        "Sin cliente"}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {vehiculoSeleccionado.clientes?.tipo_cliente || "Sin tipo"}
                      {vehiculoSeleccionado.clientes?.telefono_whatsapp
                        ? ` · ${vehiculoSeleccionado.clientes.telefono_whatsapp}`
                        : ""}
                    </p>
                  </div>
                </div>
              </div>

              {/* Historial de órdenes de servicio */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Historial de órdenes (
                  {cargandoOrdenes
                    ? "..."
                    : ordenesVehiculo.length}
                  )
                </h3>

                {cargandoOrdenes ? (
                  <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-4">
                    Cargando historial de órdenes...
                  </p>
                ) : errorOrdenes ? (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-4">
                    {errorOrdenes}
                  </p>
                ) : ordenesVehiculo.length === 0 ? (
                  <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-4">
                    Este vehículo aún no tiene órdenes de servicio registradas.
                  </p>
                ) : (
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                    {ordenesVehiculo.map((orden) => (
                      <div
                        key={orden.id_orden}
                        className="p-3.5 flex items-center justify-between text-sm"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            Orden #{orden.id_orden}
                          </p>
                          <p className="text-xs text-slate-500">
                            Fecha: {orden.fecha || "Sin fecha"} · Km:{" "}
                            {orden.kilometraje_ingreso ?? "N/A"}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                          {orden.estatus_orden || "Sin estatus"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}