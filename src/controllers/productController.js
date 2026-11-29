// src/controllers/productController.js
const Product = require('../models/Product');
const Category = require('../models/Category');

const controller = {
    index: async (req, res) => {
        try {
            const search = req.query.search || req.query.q;
            let productos = await Product.findAll();

            if (search) {
                const s = search.toLowerCase();
                productos = productos.filter(p => 
                    (p.nombre && p.nombre.toLowerCase().includes(s)) ||
                    (p.codigo_barras && p.codigo_barras.toLowerCase().includes(s))
                );
            }

            res.render('products/index', { productos, search: search || '' });
        } catch (error) {
            console.error(error);
            res.redirect('/');
        }
    },

    create: async (req, res) => {
        try {
            const categorias = await Category.findAll();
            res.render('products/create', { categorias });
        } catch (error) {
            console.error(error);
            res.redirect('/productos');
        }
    },

    store: async (req, res) => {
        try {
            const nombre = req.body.nombre ? req.body.nombre.trim() : '';

            // Código de barras (soporta codigo_barras o codigo)
            let codigo_barras = req.body.codigo_barras !== undefined ? req.body.codigo_barras : req.body.codigo;
            if (typeof codigo_barras === 'string') codigo_barras = codigo_barras.trim();
            if (!codigo_barras) codigo_barras = null;

            // Categoría
            let categoria_id = req.body.categoria_id;
            if (categoria_id === '' || categoria_id === 'null' || categoria_id === undefined) categoria_id = null;

            // Precios y costos (soporta precio_venta o precio)
            const precio_venta_raw = req.body.precio_venta !== undefined ? req.body.precio_venta : req.body.precio;
            const precio_venta = (precio_venta_raw !== undefined && precio_venta_raw !== '') ? (parseFloat(precio_venta_raw) || 0) : 0;

            const precio_compra_raw = req.body.precio_compra;
            const precio_compra = (precio_compra_raw !== undefined && precio_compra_raw !== '') ? (parseFloat(precio_compra_raw) || 0) : 0;

            // Stock (soporta stock_actual o stock)
            const stock_actual_raw = req.body.stock_actual !== undefined ? req.body.stock_actual : req.body.stock;
            const stock_actual = (stock_actual_raw !== undefined && stock_actual_raw !== '') ? (parseInt(stock_actual_raw, 10) || 0) : 0;

            const stock_minimo_raw = req.body.stock_minimo;
            const stock_minimo = (stock_minimo_raw !== undefined && stock_minimo_raw !== '') ? (parseInt(stock_minimo_raw, 10) || 5) : 5;

            // Imagen
            let imagen_url = null;
            if (req.file) imagen_url = '/uploads/' + req.file.filename;

            await Product.create({
                nombre, 
                codigo_barras, 
                categoria_id, 
                precio_compra, 
                precio_venta, 
                stock_actual, 
                stock_minimo,
                imagen_url
            });

            req.flash('success', 'Producto creado correctamente');
            res.redirect('/productos');
        } catch (error) {
            console.error('Error detallado al crear producto:', error);
            req.flash('error', 'Error al crear producto: ' + error.message);
            res.redirect('/productos/crear');
        }
    },

    edit: async (req, res) => {
        try {
            const producto = await Product.findById(req.params.id);
            if (!producto) {
                req.flash('error', 'Producto no encontrado');
                return res.redirect('/productos');
            }
            const categorias = await Category.findAll();
            res.render('products/edit', { producto, categorias });
        } catch (error) {
            res.redirect('/productos');
        }
    },

    update: async (req, res) => {
        try {
            const nombre = req.body.nombre ? req.body.nombre.trim() : '';

            let codigo_barras = req.body.codigo_barras !== undefined ? req.body.codigo_barras : req.body.codigo;
            if (typeof codigo_barras === 'string') codigo_barras = codigo_barras.trim();
            if (!codigo_barras) codigo_barras = null;

            let categoria_id = req.body.categoria_id;
            if (categoria_id === '' || categoria_id === 'null' || categoria_id === undefined) categoria_id = null;

            const precio_venta_raw = req.body.precio_venta !== undefined ? req.body.precio_venta : req.body.precio;
            const precio_venta = (precio_venta_raw !== undefined && precio_venta_raw !== '') ? (parseFloat(precio_venta_raw) || 0) : 0;

            const precio_compra_raw = req.body.precio_compra;
            const precio_compra = (precio_compra_raw !== undefined && precio_compra_raw !== '') ? (parseFloat(precio_compra_raw) || 0) : 0;

            const stock_actual_raw = req.body.stock_actual !== undefined ? req.body.stock_actual : req.body.stock;
            const stock_actual = (stock_actual_raw !== undefined && stock_actual_raw !== '') ? (parseInt(stock_actual_raw, 10) || 0) : 0;

            const stock_minimo_raw = req.body.stock_minimo;
            const stock_minimo = (stock_minimo_raw !== undefined && stock_minimo_raw !== '') ? (parseInt(stock_minimo_raw, 10) || 5) : 5;

            let imagen_url = null;
            if (req.file) imagen_url = '/uploads/' + req.file.filename;

            await Product.update(req.params.id, {
                nombre, 
                codigo_barras, 
                categoria_id, 
                precio_compra, 
                precio_venta, 
                stock_actual, 
                stock_minimo,
                imagen_url
            });

            req.flash('success', 'Producto actualizado correctamente');
            res.redirect('/productos');
        } catch (error) {
            console.error('Error detallado al actualizar producto:', error);
            req.flash('error', 'Error al actualizar producto: ' + error.message);
            res.redirect('/productos/editar/' + req.params.id);
        }
    },

    toggle: async (req, res) => {
        try {
            const { id } = req.params;
            await Product.toggleStatus(id);
            req.flash('success', 'Estado del producto actualizado');
            res.redirect('/productos');
        } catch (error) {
            console.error(error);
            req.flash('error', 'No se pudo cambiar el estado');
            res.redirect('/productos');
        }
    },

    printBarcodes: async (req, res) => {
        try {
            const { id } = req.params;
            const producto = await Product.findById(id);
            
            if (!producto) {
                req.flash('error', 'Producto no encontrado');
                return res.redirect('/productos');
            }

            res.render('products/barcodes', { producto });
        } catch (error) {
            console.error(error);
            res.redirect('/productos');
        }
    }
};

module.exports = controller;
