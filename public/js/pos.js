// public/js/pos.js — Boutique POS Engine (WCAG 2.1 / W3C Accessible)

'use strict';

/* ============================================================
   ESTADO GLOBAL
   ============================================================ */
let carrito = [];
let totalVenta = 0;
let clienteSeleccionadoActual = null;
let metodoPagoSeleccionado = 'Efectivo';
let lastFocusedBeforeCobroModal = null;
let lastFocusedBeforeAperturaModal = null;

/* ============================================================
   SONIDO DE CONFIRMACIÓN (beep) - Con dualidad sensorial visual
   ============================================================ */
function beep(frequency = 880, duration = 80) {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration / 1000);
    } catch(e) { /* Silencioso si el navegador no permite audio */ }
}

function beepError() { beep(300, 200); }

/* ============================================================
   TOAST BOUTIQUE (Notificaciones accesibles con Live Region)
   ============================================================ */
function mostrarToast(mensaje, tipo = 'success', duracion = 2800) {
    const container = document.getElementById('posToastContainer');
    if (!container) return;

    const icons = { success: 'bi-check-circle-fill', error: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill' };
    const toast = document.createElement('div');
    toast.className = `pos-toast ${tipo}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `<i class="bi ${icons[tipo] || icons.success}" aria-hidden="true"></i><span>${mensaje}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, duracion);
}

/* ============================================================
   BUSCADOR DE TEXTO (filtra la cuadrícula)
   ============================================================ */
function filtrarProductos() {
    const texto = (document.getElementById('buscadorProducto')?.value || '').toLowerCase().trim();
    document.querySelectorAll('.producto-card-container').forEach(card => {
        const nombre = card.getAttribute('data-nombre') || '';
        const codigo = card.getAttribute('data-codigo') || '';
        card.style.display = (nombre.includes(texto) || codigo.includes(texto)) ? '' : 'none';
    });
}

/* ============================================================
   ESCÁNER DE CÓDIGO DE BARRAS
   ============================================================ */
(function initScanner() {
    const scannerInput = document.getElementById('scannerInput');
    if (!scannerInput) return;

    let buffer = '';
    let lastKeyTime = 0;
    const MAX_INTERVAL = 80;

    scannerInput.addEventListener('keydown', function(e) {
        const now = Date.now();

        if (e.key === 'Enter') {
            e.preventDefault();
            if (buffer.trim().length > 0) {
                procesarCodigoBarras(buffer.trim());
                buffer = '';
                scannerInput.value = '';
            }
            return;
        }

        if (e.key.length === 1) {
            if (now - lastKeyTime > MAX_INTERVAL && buffer.length > 0) {
                buffer = '';
            }
            buffer += e.key;
            lastKeyTime = now;
        }
    });

    scannerInput.addEventListener('paste', function(e) {
        e.preventDefault();
        const texto = (e.clipboardData || window.clipboardData).getData('text').trim();
        if (texto) procesarCodigoBarras(texto);
        scannerInput.value = '';
    });
})();

function procesarCodigoBarras(codigo) {
    const codigoLower = codigo.toLowerCase();
    const producto = (typeof listaGlobalProductos !== 'undefined' ? listaGlobalProductos : []).find(p =>
        p.codigo_barras && p.codigo_barras.toLowerCase() === codigoLower
    );

    const scannerInput = document.getElementById('scannerInput');

    if (producto) {
        if (producto.stock_actual <= 0) {
            mostrarToast(`Sin stock: ${producto.nombre}`, 'warning');
            beepError();
            return;
        }
        agregarAlCarrito(
            producto.id, producto.nombre,
            producto.precio_venta, producto.stock_actual,
            producto.imagen_url || ''
        );
        beep();
        if (scannerInput) {
            scannerInput.classList.add('scanned');
            setTimeout(() => scannerInput.classList.remove('scanned'), 700);
        }
    } else {
        mostrarToast(`Código no encontrado: <strong>${codigo}</strong>`, 'error', 3000);
        beepError();
    }

    if (scannerInput) scannerInput.value = '';
}

/* ============================================================
   CARRITO — AGREGAR PRODUCTO
   ============================================================ */
function agregarAlCarrito(id, nombre, precio, stock, imagen) {
    const itemExistente = carrito.find(i => i.producto_id == id);
    const cantidadActual = itemExistente ? itemExistente.cantidad : 0;

    if (cantidadActual + 1 > stock) {
        mostrarToast(`¡Stock insuficiente! Solo quedan ${stock} unidades.`, 'warning');
        beepError();
        return;
    }

    if (itemExistente) {
        itemExistente.cantidad++;
        itemExistente.subtotal = (itemExistente.cantidad * itemExistente.precio) - itemExistente.descuento;
    } else {
        carrito.push({
            producto_id: id,
            nombre,
            cantidad: 1,
            precio: parseFloat(precio),
            descuento: 0,
            subtotal: parseFloat(precio),
            imagen: imagen || ''
        });
    }
    beep(950, 60);
    actualizarCarrito();
    mostrarToast(`Agregado: ${nombre}`, 'success', 1200);
}

/* ============================================================
   CARRITO — ACTUALIZAR CANTIDAD
   ============================================================ */
function actualizarCantidad(index, delta) {
    const item = carrito[index];
    if (!item) return;
    const nuevaCantidad = item.cantidad + delta;

    if (nuevaCantidad <= 0) { eliminarItem(index); return; }

    const prod = (typeof listaGlobalProductos !== 'undefined' ? listaGlobalProductos : []).find(p => p.id == item.producto_id);
    if (prod && nuevaCantidad > prod.stock_actual) {
        mostrarToast(`Stock máximo: ${prod.stock_actual}`, 'warning');
        beepError();
        return;
    }

    item.cantidad = nuevaCantidad;
    item.subtotal = (item.precio * item.cantidad) - item.descuento;
    if (item.subtotal < 0) item.subtotal = 0;
    actualizarCarrito();
}

/* ============================================================
   CARRITO — ACTUALIZAR DESCUENTO
   ============================================================ */
function actualizarDescuento(index, valor) {
    const item = carrito[index];
    if (!item) return;
    let desc = parseFloat(valor) || 0;
    const max = item.precio * item.cantidad;
    if (desc < 0) desc = 0;
    if (desc > max) { mostrarToast('Descuento no puede superar el precio', 'warning'); desc = 0; }
    item.descuento = desc;
    item.subtotal = max - desc;
    actualizarCarrito();
}

/* ============================================================
   CARRITO — ELIMINAR ÍTEM
   ============================================================ */
function eliminarItem(index) {
    const item = carrito[index];
    const nombreItem = item ? item.nombre : 'Producto';
    carrito.splice(index, 1);
    actualizarCarrito();
    mostrarToast(`Eliminado del carrito: ${nombreItem}`, 'warning', 1500);
}

/* ============================================================
   CARRITO — RENDERIZAR
   ============================================================ */
function actualizarCarrito() {
    const contenedor   = document.getElementById('tablaProductos');
    const emptyMsg     = document.getElementById('emptyCartMsg');
    const totalSpan    = document.getElementById('totalVenta');
    const btnFinalizar = document.getElementById('btnFinalizar');
    const btnTotal     = document.getElementById('btnTotal');
    const countPill    = document.getElementById('cartCountPill');
    const navBadge     = document.getElementById('navBadge');

    if (!contenedor) return;

    contenedor.innerHTML = '';
    totalVenta = 0;

    const moneda = (typeof SHOP_MONEDA !== 'undefined') ? SHOP_MONEDA : 'S/';
    const totalItems = carrito.reduce((s, i) => s + i.cantidad, 0);

    if (carrito.length === 0) {
        if (emptyMsg) emptyMsg.style.display = 'flex';
        if (navBadge) navBadge.style.display = 'none';
    } else {
        if (emptyMsg) emptyMsg.style.display = 'none';
        if (navBadge) { navBadge.style.display = 'flex'; navBadge.textContent = totalItems; }
    }

    if (countPill) countPill.textContent = `${totalItems} ítem${totalItems !== 1 ? 's' : ''}`;

    carrito.forEach((item, idx) => {
        totalVenta += item.subtotal;

        const imgPath = item.imagen ? item.imagen : '/uploads/1767809367672.png';
        const thumb = `
            <div class="ci-thumb" aria-hidden="true">
                <img src="${imgPath}" alt="" onerror="this.onerror=null; this.src='/uploads/1767809367672.png';">
            </div>`;

        const html = `
            <div class="pos-cart-row">
                ${thumb}
                <div class="ci-info">
                    <div class="ci-name" title="${item.nombre}">${item.nombre}</div>
                    <div class="ci-unit-price">${moneda} ${item.precio.toFixed(2)} c/u</div>
                    <div class="ci-disc-wrap">
                        <label for="descItem_${idx}" class="ci-disc-label">Desc:</label>
                        <input type="number" id="descItem_${idx}" class="ci-disc-input" value="${item.descuento}"
                               min="0" step="0.50"
                               aria-label="Descuento en soles para ${item.nombre}"
                               onchange="actualizarDescuento(${idx}, this.value)">
                    </div>
                </div>
                <div class="ci-qty-row">
                    <button type="button" class="ci-qty-btn" onclick="actualizarCantidad(${idx}, -1)" title="Disminuir cantidad" aria-label="Disminuir una unidad de ${item.nombre}">−</button>
                    <span class="ci-qty-val" aria-label="${item.cantidad} unidades">${item.cantidad}</span>
                    <button type="button" class="ci-qty-btn" onclick="actualizarCantidad(${idx}, 1)" title="Aumentar cantidad" aria-label="Aumentar una unidad de ${item.nombre}">+</button>
                </div>
                <div class="ci-subtotal" aria-label="Subtotal ${moneda} ${item.subtotal.toFixed(2)}">${moneda} ${item.subtotal.toFixed(2)}</div>
                <button type="button" class="ci-remove" onclick="eliminarItem(${idx})" title="Eliminar del pedido" aria-label="Eliminar ${item.nombre} del carrito">
                    <i class="bi bi-trash3-fill" aria-hidden="true"></i>
                </button>
            </div>`;
        contenedor.innerHTML += html;
    });

    if (totalSpan) totalSpan.textContent = totalVenta.toFixed(2);
    if (btnFinalizar) btnFinalizar.disabled = (carrito.length === 0);
    if (btnTotal) {
        btnTotal.textContent = carrito.length > 0
            ? `${moneda} ${totalVenta.toFixed(2)} · Finalizar cobro`
            : '';
    }
}

/* ============================================================
   BÚSQUEDA DE CLIENTE POR DNI / RUC CON LUPA (Accesible)
   ============================================================ */
function initClientSearch() {
    const inputDni = document.getElementById('inputBuscarDni');
    const dropdown = document.getElementById('dropdownClientesDni');
    const clientes = (typeof listaGlobalClientes !== 'undefined') ? listaGlobalClientes : [];

    if (!inputDni || !dropdown) return;

    inputDni.addEventListener('input', function() {
        const query = this.value.trim().toLowerCase();
        if (!query) {
            dropdown.style.display = 'none';
            dropdown.innerHTML = '';
            inputDni.setAttribute('aria-expanded', 'false');
            return;
        }

        const filtrados = clientes.filter(c => {
            const dni = (c.documento || '').toLowerCase();
            const nom = (c.nombre || '').toLowerCase();
            return dni.includes(query) || nom.includes(query);
        });

        if (filtrados.length === 0) {
            dropdown.innerHTML = `<div class="p-2 text-center text-muted small"><i class="bi bi-info-circle me-1" aria-hidden="true"></i>No se encontró cliente con ese DNI/RUC</div>`;
            dropdown.style.display = 'block';
            inputDni.setAttribute('aria-expanded', 'true');
            return;
        }

        dropdown.innerHTML = filtrados.slice(0, 8).map(c => {
            const etiquetaDoc = (c.documento && c.documento.length > 8) ? 'RUC' : 'DNI';
            return `
            <div class="pos-client-dropdown-item" role="option" tabindex="0" onclick="seleccionarClientePorId(${c.id})" onkeydown="if(event.key==='Enter'||event.key===' ') { event.preventDefault(); seleccionarClientePorId(${c.id}); }">
                <span class="pos-client-item-name">${c.nombre}</span>
                <span class="pos-client-item-dni"><i class="bi bi-card-text me-1" aria-hidden="true"></i>${etiquetaDoc}: ${c.documento || 'S/D'}</span>
            </div>`;
        }).join('');
        dropdown.style.display = 'block';
        inputDni.setAttribute('aria-expanded', 'true');
    });

    inputDni.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowDown') {
            const firstItem = dropdown.querySelector('.pos-client-dropdown-item');
            if (firstItem && dropdown.style.display !== 'none') {
                e.preventDefault();
                firstItem.focus();
            }
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            const query = this.value.trim().toLowerCase();
            if (!query) return;
            const match = clientes.find(c => (c.documento || '').toLowerCase() === query || (c.nombre || '').toLowerCase().includes(query));
            if (match) {
                seleccionarCliente(match);
            }
        }
        if (e.key === 'Escape') {
            dropdown.style.display = 'none';
            inputDni.setAttribute('aria-expanded', 'false');
        }
    });

    // Cerrar dropdown al hacer click afuera
    document.addEventListener('click', function(e) {
        if (!inputDni.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.style.display = 'none';
            inputDni.setAttribute('aria-expanded', 'false');
        }
    });
}

function seleccionarClientePorId(id) {
    const clientes = (typeof listaGlobalClientes !== 'undefined') ? listaGlobalClientes : [];
    const cliente = clientes.find(c => c.id == id);
    if (cliente) seleccionarCliente(cliente);
}

function seleccionarCliente(cliente) {
    clienteSeleccionadoActual = cliente;
    const hiddenSelect = document.getElementById('selectCliente');
    const searchBox    = document.getElementById('posClientSearchBox');
    const cardSelected = document.getElementById('clienteSeleccionadoCard');
    const nameEl       = document.getElementById('posClienteNombre');
    const dniEl        = document.getElementById('posClienteDni');
    const dropdown     = document.getElementById('dropdownClientesDni');
    const inputDni     = document.getElementById('inputBuscarDni');

    if (hiddenSelect) hiddenSelect.value = cliente.id;
    if (nameEl) nameEl.textContent = cliente.nombre;
    const tipoDoc = (cliente.documento && cliente.documento.length > 8) ? 'RUC' : 'DNI';
    if (dniEl) dniEl.innerHTML = `<i class="bi bi-card-text me-1" aria-hidden="true"></i>${tipoDoc}: <strong>${cliente.documento || 'Sin doc.'}</strong>`;

    if (searchBox) searchBox.style.display = 'none';
    if (cardSelected) cardSelected.style.display = 'block';
    if (dropdown) { dropdown.style.display = 'none'; dropdown.innerHTML = ''; }
    if (inputDni) inputDni.setAttribute('aria-expanded', 'false');
    
    mostrarToast(`Cliente seleccionado: ${cliente.nombre}`, 'success', 1500);
}

function limpiarClienteSeleccionado() {
    clienteSeleccionadoActual = null;
    const hiddenSelect = document.getElementById('selectCliente');
    const searchBox    = document.getElementById('posClientSearchBox');
    const cardSelected = document.getElementById('clienteSeleccionadoCard');
    const inputDni     = document.getElementById('inputBuscarDni');
    const dropdown     = document.getElementById('dropdownClientesDni');

    if (hiddenSelect) hiddenSelect.value = '';
    if (cardSelected) cardSelected.style.display = 'none';
    if (searchBox) searchBox.style.display = 'block';
    if (dropdown) { dropdown.style.display = 'none'; dropdown.innerHTML = ''; }
    if (inputDni) {
        inputDni.value = '';
        inputDni.setAttribute('aria-expanded', 'false');
        inputDni.focus();
    }
}

/* ============================================================
   MODAL OBLIGATORIO: APERTURA DE CAJA (Accesible con Focus Trap)
   ============================================================ */
function mostrarModalAperturaCaja() {
    const modal = document.getElementById('posAperturaCajaModal');
    if (modal) {
        lastFocusedBeforeAperturaModal = document.activeElement;
        modal.classList.add('show');
        modal.setAttribute('aria-hidden', 'false');
        setTimeout(() => {
            const input = document.getElementById('montoInicialModalInput');
            if (input) {
                input.focus();
            }
        }, 150);
    }
}

async function ejecutarAperturaCajaModal(e) {
    if (e) e.preventDefault();
    const input = document.getElementById('montoInicialModalInput');
    const val = input?.value ? input.value.trim() : '';
    const monto = val === '' ? 0 : (parseFloat(val) || 0);
    const btn = document.getElementById('btnConfirmarAperturaModal');

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Iniciando turno...';
    }

    try {
        const resp = await fetch('/caja/apertura', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ monto_inicial: monto })
        });

        const res = await resp.json();
        if (res.success) {
            window.cajaAbierta = true;
            window.necesitaApertura = false;
            const modal = document.getElementById('posAperturaCajaModal');
            if (modal) {
                modal.classList.remove('show');
                modal.setAttribute('aria-hidden', 'true');
            }
            mostrarToast(`✅ Caja abierta con S/ ${monto.toFixed(2)}. ¡Listo para vender!`, 'success', 3000);
            
            const btnCajaHeader = document.querySelector('.pos-header a[href*="/caja/"]');
            if (btnCajaHeader) {
                btnCajaHeader.href = '/caja/cierre';
                btnCajaHeader.className = 'btn btn-boutique btn-sm px-3';
                btnCajaHeader.setAttribute('aria-label', 'Cerrar caja registradora');
                btnCajaHeader.innerHTML = '<i class="bi bi-lock-fill me-1" aria-hidden="true"></i> Cerrar Caja';
            }

            const scanner = document.getElementById('scannerInput');
            if (scanner) scanner.focus();
        } else {
            mostrarToast('Error al abrir caja: ' + (res.message || 'Intente nuevamente'), 'error');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="bi bi-check2-circle me-1" aria-hidden="true"></i> INICIAR TURNO DE VENTA';
            }
        }
    } catch (err) {
        console.error(err);
        mostrarToast('Error de conexión al abrir caja', 'error');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-check2-circle me-1" aria-hidden="true"></i> INICIAR TURNO DE VENTA';
        }
    }
}

/* ============================================================
   MODAL DE CONFIRMACIÓN DE COBRO (Accesible con Focus Trap)
   ============================================================ */
function abrirModalCobrar() {
    if (typeof window.cajaAbierta !== 'undefined' && !window.cajaAbierta) {
        mostrarModalAperturaCaja();
        mostrarToast('⚠️ Debes registrar el monto inicial de caja para comenzar el día', 'warning');
        return;
    }

    const hiddenSelect = document.getElementById('selectCliente');
    const clienteId = hiddenSelect ? hiddenSelect.value : null;

    if (!clienteId) {
        mostrarToast('⚠️ Debes buscar y seleccionar un cliente por DNI/RUC antes de cobrar', 'warning');
        limpiarClienteSeleccionado();
        return;
    }
    if (carrito.length === 0) {
        mostrarToast('⚠️ Agrega productos al carrito antes de cobrar', 'warning');
        return;
    }

    const moneda = (typeof SHOP_MONEDA !== 'undefined') ? SHOP_MONEDA : 'S/';
    const totalItems = carrito.reduce((s, i) => s + i.cantidad, 0);

    const modalCliente = document.getElementById('modalResumenCliente');
    const modalItems   = document.getElementById('modalResumenItems');
    const modalTotal   = document.getElementById('modalResumenTotal');

    if (modalCliente) {
        const tipoDoc = (clienteSeleccionadoActual?.documento && clienteSeleccionadoActual.documento.length > 8) ? 'RUC' : 'DNI';
        const doc = clienteSeleccionadoActual?.documento ? `(${tipoDoc}: ${clienteSeleccionadoActual.documento})` : '';
        modalCliente.textContent = `${clienteSeleccionadoActual?.nombre || 'Cliente'} ${doc}`;
    }
    if (modalItems) {
        modalItems.textContent = `${totalItems} producto${totalItems !== 1 ? 's' : ''}`;
    }
    if (modalTotal) {
        modalTotal.textContent = `${moneda} ${totalVenta.toFixed(2)}`;
    }

    if (!metodoPagoSeleccionado) metodoPagoSeleccionado = 'Efectivo';
    actualizarBotonesMetodoModal(metodoPagoSeleccionado);

    const modal = document.getElementById('posCobrarModal');
    if (modal) {
        lastFocusedBeforeCobroModal = document.activeElement;
        modal.classList.add('show');
        modal.setAttribute('aria-hidden', 'false');
        const cancelBtn = document.getElementById('btnCancelarCobroModal');
        if (cancelBtn) cancelBtn.focus();
    }
}

function cerrarModalCobrar() {
    const modal = document.getElementById('posCobrarModal');
    if (modal) {
        modal.classList.remove('show');
        modal.setAttribute('aria-hidden', 'true');
        if (lastFocusedBeforeCobroModal && typeof lastFocusedBeforeCobroModal.focus === 'function') {
            lastFocusedBeforeCobroModal.focus();
        }
        lastFocusedBeforeCobroModal = null;
    }
}

function seleccionarMetodoModal(metodo) {
    metodoPagoSeleccionado = metodo;
    actualizarBotonesMetodoModal(metodo);
}

function actualizarBotonesMetodoModal(metodo) {
    document.querySelectorAll('.pos-modal-method-btn').forEach(btn => {
        const isActive = (btn.getAttribute('data-method') === metodo);
        if (isActive) {
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
        } else {
            btn.classList.remove('active');
            btn.setAttribute('aria-pressed', 'false');
        }
    });
}

async function ejecutarCobroConfirmado() {
    const clienteId = document.getElementById('selectCliente')?.value;
    const metodoPago = metodoPagoSeleccionado || 'Efectivo';

    if (!clienteId || carrito.length === 0) {
        cerrarModalCobrar();
        return;
    }

    const btnConfirmar = document.getElementById('btnConfirmarVentaModal');
    if (btnConfirmar) {
        btnConfirmar.disabled = true;
        btnConfirmar.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Cobrando...';
    }

    try {
        const resp = await fetch('/ventas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cliente_id: clienteId,
                tipo_comprobante: 'boleta',
                metodo_pago: metodoPago,
                total: totalVenta,
                items: carrito
            })
        });

        const resultado = await resp.json();

        if (resultado.success) {
            beep(1000, 150);
            mostrarToast('✅ Venta registrada exitosamente', 'success', 1500);
            cerrarModalCobrar();
            setTimeout(() => { window.location.href = '/ventas/' + resultado.id; }, 800);
        } else if (resultado.requiresCaja) {
            cerrarModalCobrar();
            window.cajaAbierta = false;
            mostrarModalAperturaCaja();
            mostrarToast(resultado.message, 'warning');
            if (btnConfirmar) {
                btnConfirmar.disabled = false;
                btnConfirmar.innerHTML = '<i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Confirmar y Cobrar';
            }
        } else {
            mostrarToast('Error: ' + resultado.message, 'error');
            beepError();
            if (btnConfirmar) {
                btnConfirmar.disabled = false;
                btnConfirmar.innerHTML = '<i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Confirmar y Cobrar';
            }
        }
    } catch (e) {
        console.error(e);
        mostrarToast('Error de conexión al procesar la venta.', 'error');
        beepError();
        if (btnConfirmar) {
            btnConfirmar.disabled = false;
            btnConfirmar.innerHTML = '<i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Confirmar y Cobrar';
        }
    }
}

/* ============================================================
   FOCUS TRAPPING ACCESIBLE PARA MODALES EN POS (WCAG 2.1.2)
   ============================================================ */
function setupModalTrap(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.addEventListener('keydown', function(e) {
        if (e.key === 'Tab') {
            const focusables = modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]');
            if (focusables.length === 0) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (e.shiftKey) {
                if (document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        }
    });
}

/* ============================================================
   ATAJOS DE TECLADO GLOBALES
   ============================================================ */
document.addEventListener('keydown', function(e) {
    if (e.key === 'F9') {
        e.preventDefault();
        const btn = document.getElementById('btnFinalizar');
        if (btn && !btn.disabled) abrirModalCobrar();
    }
    if (e.key === 'F2') {
        e.preventDefault();
        document.getElementById('buscadorProducto')?.focus();
    }
    if (e.key === 'F3') {
        e.preventDefault();
        document.getElementById('scannerInput')?.focus();
    }
    if (e.key === 'Escape') {
        const cobrarModal = document.getElementById('posCobrarModal');
        if (cobrarModal && cobrarModal.classList.contains('show')) {
            cerrarModalCobrar();
        }
    }
});

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    actualizarCarrito();
    initClientSearch();
    setupModalTrap('posCobrarModal');
    setupModalTrap('posAperturaCajaModal');

    // Si la caja no está abierta o requiere apertura obligatoria, mostrar ventana emergente
    if (window.necesitaApertura || (typeof window.cajaAbierta !== 'undefined' && !window.cajaAbierta)) {
        mostrarModalAperturaCaja();
    }

    const scanner = document.getElementById('scannerInput');
    if (scanner && window.cajaAbierta) scanner.focus();

    // Menú de perfil en top-header del POS
    const btnProfile = document.getElementById('btn-header-profile');
    const menuProfile = document.getElementById('header-profile-dropdown');
    if (btnProfile && menuProfile) {
        btnProfile.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = menuProfile.classList.toggle('show');
            btnProfile.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
        document.addEventListener('click', (e) => {
            if (!menuProfile.contains(e.target) && !btnProfile.contains(e.target)) {
                menuProfile.classList.remove('show');
                btnProfile.setAttribute('aria-expanded', 'false');
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && menuProfile.classList.contains('show')) {
                menuProfile.classList.remove('show');
                btnProfile.setAttribute('aria-expanded', 'false');
                btnProfile.focus();
            }
        });
    }
});
