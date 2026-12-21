import { supabase } from "../lib/supabaseClient";

// Obtener todas los vehículos con sus datos relacionados
export async function obtenerVehiculos() {
 const { data, error } = await supabase
    .from("vehiculos")
    .select(`
     vin_serie,
     id_cliente,
     placas,
     marca,
     tipo,
     modelo,
     num_economico,
     clientes (
      id_cliente,
      nombre_empresa_o_cliente,
      tipo_cliente,
      telefono_whatsapp,
      correo
      ),
     ordenes_servicio(
      id_orden
      )
   `)
   .order("id_cliente", { ascending: true })  
 
 if (error) throw error;

 return data || [];

}

// Obtener el historial de órdenes solo para el vehiculo abierto en el modal
export async function obtenerOrdenesPorVehiculo(vinSerie) {
   if (!vinSerie) return [];

   const { data, error } = await supabase
   .from("ordenes_servicio")
   .select(`
      id_orden,
      fecha,
      kilometraje_ingreso,
      estatus_orden,
      estatus_aprobacion
      `)
   .eq("vin_serie", vinSerie)
   .order("id_orden", { ascending: false });

   if (error) throw error;

   return data || [];
}

// Insertar nuevo vehiculo
export async function crearVehiculo(datosVehiculo) {
 const { data, error } = await supabase
    .from("vehiculos")
    .insert([datosVehiculo])
    .select()
    .single()

 if (error) throw error;

 return data;

}

// Actualizar datos de un vehiculos por VIN
export async function actualizarVehiculo(vinSerie, datosActualizados) {
 const { data, error } = await supabase
    .from("vehiculos")
    .update(datosActualizados)
    .eq("vin_serie", vinSerie)
    .select()
    .single();

 if (error) throw error;

 return data; 
    
}