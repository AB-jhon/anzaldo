import { supabase } from "../lib/supabaseClient";

// Obtener todos los clientes con conteo ligero de vehículos
export async function obtenerClientes() {
  const { data, error } = await supabase
    .from("clientes")
    .select(`
      id_cliente,
      nombre_empresa_o_cliente,
      tipo_cliente,
      celular,
      telefono_oficina,
      correo,
      telefono_whatsapp,
      whatsapp_opt_in,
      fecha_registro,
      vehiculos (
        vin_serie
      )
    `)
    .order("id_cliente", { ascending: false });

  if (error) throw error;

  return data || [];
}

// Obtener los vehículos de un cliente específico (para el modal de detalle)
export async function obtenerVehiculosPorCliente(idCliente) {
  if (!idCliente) return [];

  const { data, error } = await supabase
    .from("vehiculos")
    .select(`
      vin_serie,
      placas,
      marca,
      tipo,
      modelo,
      num_economico
    `)
    .eq("id_cliente", idCliente)
    .order("vin_serie", { ascending: true });

  if (error) throw error;

  return data || [];
}

// Crear un nuevo cliente
export async function crearCliente(datosCliente) {
  const { data, error } = await supabase
    .from("clientes")
    .insert([datosCliente])
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Actualizar un cliente existente
export async function actualizarCliente(idCliente, datosActualizados) {
  const { data, error } = await supabase
    .from("clientes")
    .update(datosActualizados)
    .eq("id_cliente", idCliente)
    .select()
    .single();

  if (error) throw error;

  return data;
}