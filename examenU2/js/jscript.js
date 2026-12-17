
const { useState, useEffect } = React;
const html = htm.bind(React.createElement);

// ---------- Guardado en el navegador ----------
function leer(clave, defecto) {
  return defecto;
}
function guardar(clave, valor) {}

// ---------- Algoritmo de Dijkstra ----------
function dijkstra(matriz, origen, destino) {
  const n = matriz.length;
  const dist = Array(n).fill(Infinity);
  const previo = Array(n).fill(null);
  const visitado = Array(n).fill(false);
  dist[origen] = 0;

  for (let i = 0; i < n; i++) {
    let u = -1;

    for (let j = 0; j < n; j++) {
      if (!visitado[j] && (u === -1 || dist[j] < dist[u])) {
        u = j;
      }
    }

    if (dist[u] === Infinity) break;
    visitado[u] = true;

    for (let v = 0; v < n; v++) {
      if (matriz[u][v] !== null && dist[u] + matriz[u][v] < dist[v]) {
        dist[v] = dist[u] + matriz[u][v];
        previo[v] = u;
      }
    }
  }

  if (dist[destino] === Infinity) return null;

  const camino = [];

  for (let x = destino; x !== null; x = previo[x]) {
    camino.unshift(x);
  }

  return { camino, km: dist[destino] };
}

const km = (v) => Math.round(v * 100) / 100 + " km";

// ---------- Campo de texto reutilizable ----------
function Campo({ etiqueta, valor, cambiar, modo = "text", abajo = false }) {
  return html`
    <label className=${abajo ? "d-block mb-3" : "d-flex align-items-center gap-2 mb-3"}>
      <span className="etiqueta">${etiqueta}</span>
      <input type="text" inputMode=${modo} className="form-control" value=${valor}
        onChange=${e => cambiar(e.target.value)} />
    </label>`;
}

function App() {
  const [nodos, setNodos] = useState(() => leer("nodos", []));
  const [conexiones, setConexiones] = useState(() => leer("conexiones", []));
  const [nombre, setNombre] = useState("");
  const [pesoConexion, setPesoConexion] = useState("");
  const [con, setCon] = useState({ origen: "", destino: "" });
  const [busqueda, setBusqueda] = useState({ origen: "", destino: "" });
  const [ruta, setRuta] = useState(() => leer("mejorRuta", null));
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    guardar("nodos", nodos);
    guardar("conexiones", conexiones);
  }, [nodos, conexiones]);

  useEffect(() => {
    guardar("mejorRuta", ruta);
  }, [ruta]);

  const error = (en, texto) => setAviso({ en, tipo: "danger", texto });
  const exito = (en, texto) => setAviso({ en, tipo: "success", texto });

  const mensaje = (en) => aviso && aviso.en === en &&
    html`<div className=${"alert py-2 mt-2 mb-0 alert-" + aviso.tipo} role="alert">${aviso.texto}</div>`;

  // Busca la posición del nodo ingresado
  const posicion = (texto) =>
    nodos.findIndex(n => n.toLowerCase() === texto.trim().toLowerCase());

  // Matriz de adyacencia
  const matriz = nodos.map(a => nodos.map(b => {
    const c = conexiones.find(c =>
      (c.origen === a && c.destino === b) ||
      (c.origen === b && c.destino === a)
    );

    return c ? c.peso : null;
  }));

  // 1. Ingresar nodos
  function ingresarNodo(e) {
    e.preventDefault();

    const n = nombre.trim();

    if (!n) return error("nodo", "El nombre no puede estar vacío.");
    if (/\d/.test(n)) return error("nodo", "El nombre no puede contener números.");
    if (posicion(n) >= 0) return error("nodo", "Esa ciudad ya existe.");

    setNodos([...nodos, n]);
    setNombre("");
    exito("nodo", `Ciudad ${n} ingresada.`);
  }

  // 2. Ingresar conexiones con su propio peso
  function conectar(e) {
    e.preventDefault();

    const a = posicion(con.origen);
    const b = posicion(con.destino);

    if (a < 0 || b < 0) {
      return error("con", "El origen y el destino deben ser ciudades ya ingresadas.");
    }

    if (a === b) {
      return error("con", "El origen y el destino deben ser distintos.");
    }

    const peso = Number(pesoConexion.replace(",", "."));

    if (!(peso > 0) || !isFinite(peso)) {
      return error("con", "El peso debe ser un número mayor que 0.");
    }

    const origen = nodos[a];
    const destino = nodos[b];

    const resto = conexiones.filter(c =>
      !((c.origen === origen && c.destino === destino) ||
        (c.origen === destino && c.destino === origen))
    );

    setConexiones([...resto, { origen, destino, peso }]);
    setCon({ origen: "", destino: "" });
    setPesoConexion("");
    setRuta(null);
    setAviso(null);
  }

  // 3. Buscar la mejor ruta
  function buscar(e) {
    e.preventDefault();

    const a = posicion(busqueda.origen);
    const b = posicion(busqueda.destino);

    if (a < 0 || b < 0) {
      return error("ruta", "Escribe un origen y un destino que ya existan.");
    }

    if (a === b) {
      return error("ruta", "El origen y el destino deben ser distintos.");
    }

    const r = dijkstra(matriz, a, b);

    setRuta({
      origen: nodos[a],
      destino: nodos[b],
      corta: r && {
        camino: r.camino.map(i => nodos[i]),
        km: r.km
      }
    });

    setAviso(null);
  }

  return html`
    <main className="container pb-4">

      <section className="row row-cols-2 row-cols-lg-4 g-2 mb-3">

        ${nodos.length === 0 && html`
          <p className="w-100">Aún no hay ciudades. Ingresa la primera.</p>
        `}

        ${nodos.map((n, i) => html`
          <div className="col" key=${n}>
            <div className="panel nodo p-2 text-break">
              <strong>Nodo: ${n}</strong>
              <div>Conexiones:</div>

              ${matriz[i].every(p => p === null) && html`
                <small>Ninguna</small>
              `}

              ${matriz[i].map((p, j) => p !== null && html`
                <div key=${j}>
                  <small>${nodos[j]}: ${km(p)}</small>
                </div>
              `)}
            </div>
          </div>
        `)}

      </section>

      <div className="row g-3">

        <div className="col-12 col-lg-6">
          <form className="panel sin-borde" onSubmit=${ingresarNodo}>
            <h2>Ingresar nodo</h2>

            <${Campo}
              etiqueta="Nombre"
              valor=${nombre}
              cambiar=${setNombre}
            />

            <button className="btn btn-ruta w-100">
              Ingresar nodo
            </button>

            ${mensaje("nodo")}
          </form>
        </div>

        <div className="col-12 col-lg-6">
          <form className="panel" onSubmit=${conectar} noValidate>
            <h2>Conexiones</h2>

            <${Campo}
              etiqueta="Origen"
              valor=${con.origen}
              cambiar=${v => setCon({ ...con, origen: v })}
            />

            <${Campo}
              etiqueta="Destino"
              valor=${con.destino}
              cambiar=${v => setCon({ ...con, destino: v })}
            />

            <${Campo}
              etiqueta="Peso (km)"
              modo="decimal"
              valor=${pesoConexion}
              cambiar=${v => setPesoConexion(v.replace(/[^0-9.,-]/g, ""))}
            />

            <button className="btn btn-ruta w-100">
              Establecer conexión
            </button>

            ${mensaje("con")}
          </form>
        </div>

        <div className="col-12">
          <form onSubmit=${buscar}>
            <div className="panel">
              <h2>Rutas</h2>

              <${Campo}
                etiqueta="Origen"
                valor=${busqueda.origen}
                cambiar=${v => setBusqueda({ ...busqueda, origen: v })}
              />

              <${Campo}
                etiqueta="Destino"
                valor=${busqueda.destino}
                cambiar=${v => setBusqueda({ ...busqueda, destino: v })}
              />

              ${ruta && html`
                <div className="border border-2 rounded p-2 mb-2">

                  ${!ruta.corta ? html`
                    <strong>
                      No hay ruta entre ${ruta.origen} y ${ruta.destino}
                    </strong>
                  ` : html`
                    <div>
                      <strong>
                        ${ruta.corta.camino.length === 2
                          ? "Ruta directa (" + ruta.origen + " a " + ruta.destino + "):"
                          : "Ruta con nodos intermedios (" + ruta.corta.camino.join(" → ") + "):"}
                      </strong>
                    </div>

                    <div>Distancia total: ${km(ruta.corta.km)}</div>
                  `}

                </div>
              `}
            </div>

            <button className="btn btn-ruta w-100 mt-2">
              Buscar
            </button>

            ${mensaje("ruta")}
          </form>
        </div>

      </div>
    </main>
  `;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);

