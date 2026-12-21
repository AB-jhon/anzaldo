import { useState, useEffect, useMemo } from "react";

// Importación de Sidebar
import Sidebar from "../components/Sidebar";

// Importación del servicio externo de clientes
import {
  obtenerClientes,
  obtenerVehiculosPorCliente,
  actualizarCliente,
} from "../services/clientesService";

// Importación de íconos
import {
  Search,
  Eye,
  RefreshCw,
  Building2,
  User,
  Car,
  Phone,
  Mail,
  MessageSquare,
  X,
  Pencil,
} from "lucide-react";

// Opciones fijas para el filtro por tipo de cliente
const FILTROS_TIPO = [
  { id: "todos", label: "Todos" },
  { id: "Flotilla", label: "Flotilla" },
  { id: "Particular", label: "Particular" },
];

export default function Clientes({
  perfil,
  onLogout,
  vistaActiva = "clientes",
  onCambiarVista = () => {},
}) {
  // 1. Estado para guardar la lista que viene de Supabase
  const [clientes, setClientes] = useState([]);

  // 2. Estados de carga y error
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // 3. Estados de búsqueda y filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todos");

  // 4. Estado para el modal de detalle del cliente
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);

  // 5. Estados de vehículos cargados bajo demanda en el modal
  const [vehiculosCliente, setVehiculosCliente] = useState([]);
  const [cargandoVehiculos, setCargandoVehiculos] = useState(false);
  const [errorVehiculos, setErrorVehiculos] = useState(null);

  // 6. Estados para editar datos del cliente en el modal
  const [editando, setEditando] = useState(false);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [formEdicion, setFormEdicion] = useState({
    nombre_empresa_o_cliente: "",
    tipo_cliente: "Particular",
    telefono_whatsapp: "",
    celular: "",
    telefono_oficina: "",
    correo: "",
    whatsapp_opt_in: false,
  });

  // Cargar clientes desde Supabase
  const cargarClientes = async () => {
    setCargando(true);
    setError(null);

    try {
      const data = await obtenerClientes();
      setClientes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Error al cargar los clientes.");
    } finally {
      setCargando(false);
    }
  };

  // Carga inicial al montar el componente
  useEffect(() => {
    cargarClientes();
  }, []);

  // Abrir modal y cargar vehículos del cliente bajo demanda
  const handleAbrirDetalle = async (cliente) => {
    setClienteSeleccionado(cliente);
    setVehiculosCliente([]);
    setErrorVehiculos(null);
    setEditando(false);
    setCargandoVehiculos(true);

    try {
      const unidades = await obtenerVehiculosPorCliente(cliente.id_cliente);
      setVehiculosCliente(Array.isArray(unidades) ? unidades : []);
    } catch (err) {
      setErrorVehiculos(
        err.message || "Error al cargar los vehículos del cliente."
      );
    } finally {
      setCargandoVehiculos(false);
    }
  };

  // Cerrar modal y limpiar estados
  const handleCerrarDetalle = () => {
    setClienteSeleccionado(null);
    setVehiculosCliente([]);
    setErrorVehiculos(null);
    setEditando(false);
  };

  const handleIniciarEdicion = () => {
    if (!clienteSeleccionado) return;
    setFormEdicion({
      nombre_empresa_o_cliente:
        clienteSeleccionado.nombre_empresa_o_cliente || "",
      tipo_cliente: clienteSeleccionado.tipo_cliente || "Particular",
      telefono_whatsapp: clienteSeleccionado.telefono_whatsapp || "",
      celular: clienteSeleccionado.celular || "",
      telefono_oficina: clienteSeleccionado.telefono_oficina || "",
      correo: clienteSeleccionado.correo || "",
      whatsapp_opt_in: Boolean(clienteSeleccionado.whatsapp_opt_in),
    });
    setEditando(true);
  };

  const handleCancelarEdicion = () => {
    setEditando(false);
  };

  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    if (!clienteSeleccionado) return;

    setGuardandoEdicion(true);
    try {
      const actualizado = await actualizarCliente(
        clienteSeleccionado.id_cliente,
        {
          nombre_empresa_o_cliente: formEdicion.nombre_empresa_o_cliente.trim(),
          tipo_cliente: formEdicion.tipo_cliente,
          telefono_whatsapp: formEdicion.telefono_whatsapp.trim() || null,
          celular: formEdicion.celular.trim() || null,
          telefono_oficina: formEdicion.telefono_oficina.trim() || null,
          correo: formEdicion.correo.trim() || null,
          whatsapp_opt_in: formEdicion.whatsapp_opt_in,
        }
      );

      const clienteActualizado = { ...clienteSeleccionado, ...actualizado };
      setClienteSeleccionado(clienteActualizado);
      setClientes((prev) =>
        prev.map((c) =>
          c.id_cliente === clienteSeleccionado.id_cliente
            ? clienteActualizado
            : c
        )
      );
      setEditando(false);
    } catch (err) {
      alert("Error al actualizar el cliente: " + err.message);
    } finally {
      setGuardandoEdicion(false);
    }
  };

  // Filtrado por tipo de cliente y término de búsqueda
  const clientesFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return clientes.filter((cliente) => {
      const tipo = cliente.tipo_cliente || "";
      const coincideTipo =
        filtroTipo === "todos" ||
        tipo.toLowerCase() === filtroTipo.toLowerCase();

      if (!coincideTipo) return false;
      if (!termino) return true;

      const campos = [
        cliente.nombre_empresa_o_cliente,
        cliente.correo,
        cliente.celular,
        cliente.telefono_oficina,
        cliente.telefono_whatsapp,
        cliente.tipo_cliente,
      ];

      return campos.some((campo) =>
        String(campo || "")
          .toLowerCase()
          .includes(termino)
      );
    });
  }, [clientes, busqueda, filtroTipo]);

  const formatearFecha = (fechaIso) => {
    if (!fechaIso) return "Sin registro";
    const fecha = new Date(fechaIso);
    if (Number.isNaN(fecha.getTime())) return "Sin registro";
    return fecha.toLocaleDateString("es-MX", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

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
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900">Clientes</h1>
            <p className="text-sm text-slate-500 mt-1">
              Consulta flotillas y clientes particulares, sus datos de contacto
              y las unidades asociadas.
            </p>
          </div>

          <button
            type="button"
            onClick={cargarClientes}
            disabled={cargando}
            className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition"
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
              placeholder="Buscar por nombre o empresa, correo, teléfono o WhatsApp..."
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

        {/* Tabla de clientes */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {cargando ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Cargando clientes...
            </div>
          ) : clientesFiltrados.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No se encontraron clientes con los filtros actuales.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Cliente / Empresa</th>
                    <th className="py-3.5 px-4">Contacto</th>
                    <th className="py-3.5 px-4">WhatsApp</th>
                    <th className="py-3.5 px-4 text-center">Unidades</th>
                    <th className="py-3.5 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {clientesFiltrados.map((cliente) => {
                    const totalVehiculos = cliente.vehiculos?.length || 0;
                    const esFlotilla =
                      cliente.tipo_cliente?.toLowerCase() === "flotilla";
                    const telefonoPrincipal =
                      cliente.telefono_whatsapp ||
                      cliente.celular ||
                      cliente.telefono_oficina ||
                      "Sin teléfono";

                    return (
                      <tr
                        key={cliente.id_cliente}
                        className="hover:bg-slate-50/80 transition"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                              {esFlotilla ? (
                                <Building2 className="w-4 h-4" />
                              ) : (
                                <User className="w-4 h-4" />
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {cliente.nombre_empresa_o_cliente ||
                                  "Sin nombre"}
                              </p>
                              <span className="inline-block mt-1 px-2 py-0.5 text-[11px] rounded border border-slate-200 bg-slate-50 text-slate-600">
                                {cliente.tipo_cliente || "Sin tipo"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="text-slate-800">{telefonoPrincipal}</p>
                          <p className="text-xs text-slate-500">
                            {cliente.correo || "Sin correo"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          {cliente.whatsapp_opt_in ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
                              <MessageSquare className="w-3.5 h-3.5" />
                              Activo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                              No autorizado
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                            {totalVehiculos}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleAbrirDetalle(cliente)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 transition whitespace-nowrap"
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

      {/* Modal de detalle y vehículos del cliente */}
      {clienteSeleccionado && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl overflow-hidden">
            {/* Header del modal */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 truncate">
                  {clienteSeleccionado.nombre_empresa_o_cliente || "Cliente"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  ID #{clienteSeleccionado.id_cliente} ·{" "}
                  {clienteSeleccionado.tipo_cliente || "Sin tipo"} · Alta:{" "}
                  {formatearFecha(clienteSeleccionado.fecha_registro)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCerrarDetalle}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cuerpo del modal */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Datos de contacto */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-slate-500 uppercase font-semibold">
                    Datos de contacto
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
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-500 mb-1">
                          Nombre o Empresa
                        </label>
                        <input
                          type="text"
                          required
                          value={formEdicion.nombre_empresa_o_cliente}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              nombre_empresa_o_cliente: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Tipo de cliente
                        </label>
                        <select
                          value={formEdicion.tipo_cliente}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              tipo_cliente: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        >
                          <option value="Particular">Particular</option>
                          <option value="Flotilla">Flotilla</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          WhatsApp
                        </label>
                        <input
                          type="text"
                          value={formEdicion.telefono_whatsapp}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              telefono_whatsapp: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Celular
                        </label>
                        <input
                          type="text"
                          value={formEdicion.celular}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              celular: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Tel. Oficina
                        </label>
                        <input
                          type="text"
                          value={formEdicion.telefono_oficina}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              telefono_oficina: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-500 mb-1">
                          Correo
                        </label>
                        <input
                          type="email"
                          value={formEdicion.correo}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              correo: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                        />
                      </div>
                      <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={formEdicion.whatsapp_opt_in}
                          onChange={(e) =>
                            setFormEdicion({
                              ...formEdicion,
                              whatsapp_opt_in: e.target.checked,
                            })
                          }
                        />
                        Autoriza recibir notificaciones por WhatsApp
                      </label>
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
                    <div className="flex items-start gap-2">
                      <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-semibold">
                          Teléfonos
                        </p>
                        <p className="text-slate-900">
                          WhatsApp: {clienteSeleccionado.telefono_whatsapp || "N/A"}
                        </p>
                        <p className="text-slate-700 text-xs mt-0.5">
                          Celular: {clienteSeleccionado.celular || "N/A"} · Oficina:{" "}
                          {clienteSeleccionado.telefono_oficina || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-semibold">
                          Correo electrónico
                        </p>
                        <p className="text-slate-900 break-all">
                          {clienteSeleccionado.correo || "Sin correo"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Unidades asociadas */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Vehículos registrados (
                  {cargandoVehiculos ? "..." : vehiculosCliente.length})
                </h3>

                {cargandoVehiculos ? (
                  <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-4">
                    Cargando vehículos del cliente...
                  </p>
                ) : errorVehiculos ? (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-4">
                    {errorVehiculos}
                  </p>
                ) : vehiculosCliente.length === 0 ? (
                  <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-4">
                    Este cliente aún no tiene vehículos registrados.
                  </p>
                ) : (
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                    {vehiculosCliente.map((unidad) => (
                      <div
                        key={unidad.vin_serie}
                        className="p-3.5 flex items-center justify-between gap-4 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Car className="w-4 h-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {unidad.marca} {unidad.tipo} {unidad.modelo}
                            </p>
                            <p className="text-xs text-slate-500 font-mono truncate">
                              VIN: {unidad.vin_serie}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-medium text-slate-800">
                            {unidad.placas || "Sin placas"}
                          </p>
                          {unidad.num_economico && (
                            <p className="text-xs text-slate-500">
                              Econ.: {unidad.num_economico}
                            </p>
                          )}
                        </div>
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