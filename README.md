# Farmacia - Sistema de Inventario (SvelteKit + SQLite)

Sistema base para farmacia con:

- Login con roles (`superadmin` y `cashier`)
- Permisos por rol (el cajero solo usa `POS` para vender)
- Gestión de usuarios (solo `superadmin`)
- Gestión de categorías y productos
- Inventario con costo, precio de venta, stock y stock mínimo
- POS práctico con carrito, búsqueda inteligente y scanner de código de barras
- Moneda en quetzales (GTQ)
- NIT de cliente obligatorio en caja (CF o 9 dígitos)
- Monto recibido y cálculo de cambio
- Factura PDF imprimible por venta
- Reportes con ingresos, costos y utilidad

## Stack

- SvelteKit
- SQLite (`better-sqlite3`)
- PDF (`pdfkit`)

## Ejecutar

```sh
npm install
npm run dev
```

## Acceso inicial

Al iniciar por primera vez, si no existe super admin, se crea automáticamente:

- Usuario: `admin`
- Contraseña: `admin123`

Puedes cambiarlo con variables de entorno:

```sh
ADMIN_USERNAME=tu_usuario
ADMIN_PASSWORD=tu_password
ADMIN_FULL_NAME="Tu Nombre"
```

## Módulos

- `/login`
- `/dashboard` (super admin)
- `/dashboard/users` (super admin)
- `/dashboard/categories` (super admin)
- `/dashboard/products` (super admin)
- `/dashboard/pos` (super admin y cajero)
- `/dashboard/reports` (super admin)

## Scanner de código de barras

En `POS`, el lector funciona como teclado:

1. Enfoca el campo **Scanner / Código**
2. Escanea el código
3. El lector envía `Enter` y se agrega al carrito automáticamente

También puedes ingresar SKU manualmente en ese mismo campo.

## Flujo de cobro (POS)

1. Agrega el primer producto al ticket.
2. Ingresa el NIT del cliente (`CF` o 9 dígitos).
3. Ingresa el monto recibido.
4. El sistema calcula el cambio y registra la venta.
5. Puedes abrir/generar la factura PDF para impresión.

## Productos ficticios de prueba

- Se cargan automáticamente al iniciar por primera vez si no hay productos.
- También puedes cargarlos manualmente desde `Dashboard > Productos` con el botón **Cargar productos ficticios de prueba**.

## Base de datos

El archivo SQLite se crea en:

- `data/farmacia.sqlite`

Y está ignorado en Git (`.gitignore`).

## Build

```sh
npm run build
npm run preview
```
# farmacia-test
