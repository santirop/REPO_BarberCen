const db = window.supabaseClient;
const estado = document.getElementById("estadoConexion");

const configuraciones = {
    cliente: {
        tabla: "Cliente", plural: "clientes", form: "formCliente", lista: "listaClientes",
        id: "id_cliente", titulo: "titulo-cliente", boton: "guardar-cliente",
        campos: ["nombre", "apellido", "telefono", "email"],
        leer: () => ({
            nombre: valor("nombre"), apellido: valor("apellido"),
            telefono: valor("telefono") || null, email: valor("email") || null
        }),
        columnas: ["id_cliente", "nombre", "apellido", "telefono", "email"],
        celdas: r => [r.id_cliente, r.nombre, r.apellido, r.telefono || "—", r.email || "—"],
        tituloNuevo: "Registrar cliente", tituloEditar: "Editar cliente",
        botonNuevo: "Guardar cliente", botonEditar: "Actualizar cliente"
    },
    barbero: {
        tabla: "Barbero", plural: "barberos", form: "formBarbero", lista: "listaBarberos",
        id: "id_barbero", titulo: "titulo-barbero", boton: "guardar-barbero",
        campos: ["nombre_barbero", "apellido_barbero", "telefono_barbero"],
        leer: () => ({
            nombre: valor("nombre_barbero"), apellido: valor("apellido_barbero"),
            telefono: valor("telefono_barbero") || null
        }),
        columnas: ["id_barbero", "nombre", "apellido", "telefono"],
        celdas: r => [r.id_barbero, r.nombre, r.apellido, r.telefono || "—"],
        tituloNuevo: "Registrar barbero", tituloEditar: "Editar barbero",
        botonNuevo: "Guardar barbero", botonEditar: "Actualizar barbero"
    },
    servicio: {
        tabla: "Servicio", plural: "servicios", form: "formServicio", lista: "listaServicios",
        id: "id_servicio", titulo: "titulo-servicio", boton: "guardar-servicio",
        campos: ["nombre_servicio", "precio_servicio"],
        leer: () => ({ nombre: valor("nombre_servicio"), precio: Number(valor("precio_servicio")) }),
        columnas: ["id_servicio", "nombre", "precio"],
        celdas: r => [r.id_servicio, r.nombre, "$ " + Number(r.precio).toLocaleString("es-AR")],
        tituloNuevo: "Registrar servicio", tituloEditar: "Editar servicio",
        botonNuevo: "Guardar servicio", botonEditar: "Actualizar servicio"
    },
    turno: {
        tabla: "Turno", plural: "turnos", form: "formTurno", lista: "listaTurnos",
        id: "id_turno", titulo: "titulo-turno", boton: "guardar-turno",
        campos: ["turno_cliente", "turno_barbero", "turno_servicio", "turno_fecha", "turno_hora", "turno_estado"],
        leer: () => ({
            id_cliente: Number(valor("turno_cliente")),
            id_barbero: Number(valor("turno_barbero")),
            id_servicio: Number(valor("turno_servicio")),
            fecha: valor("turno_fecha"), hora: valor("turno_hora"),
            estado: valor("turno_estado")
        }),
        columnas: ["id_turno", "id_cliente", "id_barbero", "id_servicio", "fecha", "hora", "estado"],
        celdas: r => [
            r.id_turno, nombreDe("Cliente", r.id_cliente), nombreDe("Barbero", r.id_barbero),
            nombreDe("Servicio", r.id_servicio), r.fecha, String(r.hora).slice(0, 5), r.estado
        ],
        tituloNuevo: "Registrar turno", tituloEditar: "Editar turno",
        botonNuevo: "Guardar turno", botonEditar: "Actualizar turno"
    }
};

const cache = { Cliente: [], Barbero: [], Servicio: [], Turno: [] };

function valor(id) {
    return document.getElementById(id).value.trim();
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[c]);
}

function mostrarEstado(mensaje, error = false) {
    estado.textContent = mensaje;
    estado.style.color = error ? "#ff7777" : "#48b77a";
}

function nombreDe(tabla, id) {
    const registro = cache[tabla].find(item => String(item[
        tabla === "Cliente" ? "id_cliente" :
        tabla === "Barbero" ? "id_barbero" : "id_servicio"
    ]) === String(id));
    if (!registro) return "Registro #" + id;
    return tabla === "Servicio" ? registro.nombre :
        [registro.nombre, registro.apellido].filter(Boolean).join(" ");
}

function limpiar(tipo) {
    const c = configuraciones[tipo];
    document.getElementById(c.form).reset();
    document.getElementById(c.id).value = "";
    document.getElementById(c.titulo).textContent = c.tituloNuevo;
    document.getElementById(c.boton).textContent = c.botonNuevo;
    document.querySelector('[data-cancelar="' + tipo + '"]').hidden = true;
}

async function consultar(tipo) {
    const c = configuraciones[tipo];
    const { data, error } = await db.from(c.tabla).select("*").order(c.id, { ascending: true });
    if (error) throw error;
    cache[c.tabla] = data || [];
    dibujar(tipo);
    return data || [];
}

function dibujar(tipo) {
    const c = configuraciones[tipo];
    const cuerpo = document.getElementById(c.lista);
    cuerpo.innerHTML = "";
    const registros = cache[c.tabla];

    if (!registros.length) {
        cuerpo.innerHTML = '<tr><td colspan="' + (c.columnas.length + 1) + '">Todavía no hay ' + c.plural + ' registrados.</td></tr>';
        return;
    }

    registros.forEach(registro => {
        const fila = document.createElement("tr");
        const valores = c.celdas(registro);
        fila.innerHTML = valores.map(v => "<td>" + escaparHTML(v) + "</td>").join("") +
            '<td><button class="accion" type="button" data-accion="editar" data-tipo="' + tipo + '" data-id="' + escaparHTML(registro[c.id]) + '">Editar</button>' +
            '<button class="accion eliminar" type="button" data-accion="eliminar" data-tipo="' + tipo + '" data-id="' + escaparHTML(registro[c.id]) + '">Eliminar</button></td>';
        cuerpo.appendChild(fila);
    });
}

async function cargarTodo() {
    try {
        for (const tipo of Object.keys(configuraciones)) await consultar(tipo);
        cargarOpciones();
        mostrarEstado("Conectado a Supabase. Datos actualizados.");
    } catch (error) {
        mostrarEstado("Error al cargar datos: " + error.message, true);
    }
}

function cargarOpciones() {
    const opciones = [
        ["turno_cliente", cache.Cliente, "id_cliente", r => r.nombre + " " + r.apellido, "Seleccionar cliente"],
        ["turno_barbero", cache.Barbero, "id_barbero", r => r.nombre + " " + r.apellido, "Seleccionar barbero"],
        ["turno_servicio", cache.Servicio, "id_servicio", r => r.nombre + " - $ " + Number(r.precio).toLocaleString("es-AR"), "Seleccionar servicio"]
    ];
    opciones.forEach(([id, datos, clave, etiqueta, inicial]) => {
        const select = document.getElementById(id);
        const seleccionado = select.value;
        select.innerHTML = '<option value="">' + inicial + '</option>' +
            datos.map(r => '<option value="' + escaparHTML(r[clave]) + '">' + escaparHTML(etiqueta(r)) + '</option>').join("");
        if (datos.some(r => String(r[clave]) === seleccionado)) select.value = seleccionado;
    });
}

async function guardar(tipo, evento) {
    evento.preventDefault();
    const c = configuraciones[tipo];
    const id = document.getElementById(c.id).value;
    const datos = c.leer();
    const boton = document.getElementById(c.boton);
    boton.disabled = true;
    mostrarEstado(id ? "Actualizando " + c.plural + "..." : "Guardando " + c.plural + "...");

    try {
        const consulta = id
            ? db.from(c.tabla).update(datos).eq(c.id, id)
            : db.from(c.tabla).insert([datos]);
        const { error } = await consulta;
        if (error) throw error;
        limpiar(tipo);
        await cargarTodo();
        mostrarEstado(id ? "Registro actualizado correctamente." : "Registro guardado correctamente.");
    } catch (error) {
        mostrarEstado("No se pudo guardar: " + error.message, true);
    } finally {
        boton.disabled = false;
    }
}

async function editar(tipo, id) {
    const c = configuraciones[tipo];
    try {
        const { data, error } = await db.from(c.tabla).select("*").eq(c.id, id).single();
        if (error) throw error;
        document.getElementById(c.id).value = data[c.id];

        if (tipo === "cliente") {
            document.getElementById("nombre").value = data.nombre;
            document.getElementById("apellido").value = data.apellido;
            document.getElementById("telefono").value = data.telefono || "";
            document.getElementById("email").value = data.email || "";
        } else if (tipo === "barbero") {
            document.getElementById("nombre_barbero").value = data.nombre;
            document.getElementById("apellido_barbero").value = data.apellido;
            document.getElementById("telefono_barbero").value = data.telefono || "";
        } else if (tipo === "servicio") {
            document.getElementById("nombre_servicio").value = data.nombre;
            document.getElementById("precio_servicio").value = data.precio;
        } else {
            document.getElementById("turno_cliente").value = data.id_cliente;
            document.getElementById("turno_barbero").value = data.id_barbero;
            document.getElementById("turno_servicio").value = data.id_servicio;
            document.getElementById("turno_fecha").value = data.fecha;
            document.getElementById("turno_hora").value = String(data.hora).slice(0, 5);
            document.getElementById("turno_estado").value = data.estado;
        }

        document.getElementById(c.titulo).textContent = c.tituloEditar;
        document.getElementById(c.boton).textContent = c.botonEditar;
        document.querySelector('[data-cancelar="' + tipo + '"]').hidden = false;
        document.getElementById(c.campos[0]).focus();
        mostrarEstado("Editando registro #" + id + ".");
    } catch (error) {
        mostrarEstado("No se pudo abrir el registro: " + error.message, true);
    }
}

async function eliminar(tipo, id, boton) {
    const c = configuraciones[tipo];
    if (!confirm("¿Querés eliminar este registro?")) return;
    boton.disabled = true;
    try {
        const { error } = await db.from(c.tabla).delete().eq(c.id, id);
        if (error) throw error;
        await cargarTodo();
        mostrarEstado("Registro eliminado correctamente.");
    } catch (error) {
        mostrarEstado("No se pudo eliminar. Si tiene turnos relacionados, primero modificá o eliminá esos turnos. Detalle: " + error.message, true);
        boton.disabled = false;
    }
}

// Navegación entre las cuatro pantallas.
const textosSeccion = {
    clientes: ["Administración de clientes", "Gestioná los clientes de tu barbería."],
    barberos: ["Administración de barberos", "Gestioná los profesionales de tu barbería."],
    servicios: ["Administración de servicios", "Configurá los servicios y sus precios."],
    turnos: ["Administración de turnos", "Organizá los turnos de tus clientes."]
};

document.querySelectorAll("[data-seccion]").forEach(enlace => {
    enlace.addEventListener("click", evento => {
        evento.preventDefault();
        const seccion = enlace.dataset.seccion;
        document.querySelectorAll("[data-seccion]").forEach(item => item.classList.toggle("active", item === enlace));
        document.querySelectorAll(".vista").forEach(vista => {
            const activa = vista.id === "vista-" + seccion;
            vista.hidden = !activa;
            vista.classList.toggle("activa", activa);
        });
        document.getElementById("tituloPagina").textContent = textosSeccion[seccion][0];
        document.getElementById("descripcionPagina").textContent = textosSeccion[seccion][1];
    });
});

Object.keys(configuraciones).forEach(tipo => {
    const c = configuraciones[tipo];
    document.getElementById(c.form).addEventListener("submit", evento => guardar(tipo, evento));
    document.querySelector('[data-cancelar="' + tipo + '"]').addEventListener("click", () => limpiar(tipo));
    document.getElementById(c.lista).addEventListener("click", evento => {
        const boton = evento.target.closest("button[data-accion]");
        if (!boton) return;
        if (boton.dataset.accion === "editar") editar(tipo, boton.dataset.id);
        if (boton.dataset.accion === "eliminar") eliminar(tipo, boton.dataset.id, boton);
    });
});

if (!db) {
    mostrarEstado("No se pudo conectar. Revisá la URL y la clave pública de Supabase.", true);
    Object.values(configuraciones).forEach(c => {
        document.getElementById(c.lista).innerHTML = '<tr><td colspan="' + (c.columnas.length + 1) + '">Falta configurar Supabase.</td></tr>';
    });
    document.querySelectorAll("form button[type=submit]").forEach(b => b.disabled = true);
} else {
    cargarTodo();
}