# 🔮 Pyth Network Solana Template

¡Bienvenido a la **plantilla educativa y práctica** para integrar **Pyth Network** en Solana utilizando el framework **Anchor**! 🚀

Este repositorio está diseñado para enseñarte paso a paso cómo consumir feeds de precios de criptomonedas (como SOL/USD) en tiempo real, tanto de manera externa (off-chain) usando JavaScript/TypeScript, como directamente dentro de un programa o contrato inteligente (on-chain) usando Rust.

---

## 📚 ¿Qué es Pyth Network?

**Pyth Network** es un oráculo financiero descentralizado de primera categoría que proporciona datos de mercado de alta fidelidad y baja latencia a múltiples blockchains. 

A diferencia de los oráculos tradicionales que actualizan los datos empujándolos de manera costosa periódicamente (Push Model), Pyth utiliza un **Pull Model** (Modelo de Atracción). Los actualizadores externos envían firmas criptográficas del precio actual a Solana, y tu transacción "jala" y valida esta información al momento exacto de ejecutarse. ¡Esto permite precios ultra-frescos y reduce drásticamente los costos de transacción!

---

## 🛠️ Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:
* **Solana CLI Suite** (`solana --version` >= 1.18.0)
* **Rust & Cargo** (`rustc --version` >= 1.75.0)
* **Anchor Framework** (`anchor --version` >= 0.30.0)
* **Node.js** (v18 o superior) junto con **Yarn** o **npm**

---

## 📁 Estructura de la Plantilla

```bash
├── Anchor.toml           # Configuración de red y programas de Anchor
├── Cargo.toml            # Configuración de workspace de Rust
├── package.json          # Dependencias de NodeJS (Anchor TS SDK & Pyth SDK)
├── programs/
│   └── pyth-solana-receiver-template/
│       ├── Cargo.toml    # Dependencias de Rust (SDK del receptor Pyth)
│       └── src/
│           └── lib.rs    # 🧠 Lógica on-chain del Smart Contract
└── tests/
    └── pyth-solana-receiver-template.ts # 🧪 Pruebas de integración off-chain y CPI
```

---

## 🎓 Paso a Paso: Cómo Funciona la Integración

### Paso 1: Configurar las Dependencias

Tanto en JavaScript como en Rust, requerimos los SDKs oficiales de Pyth:
* **En el contrato inteligente (`programs/.../Cargo.toml`)**:
  Importamos `pyth-solana-receiver-sdk` para validar y desempaquetar las cuentas de precios en la blockchain de forma segura.
* **En el cliente frontend o tests (`package.json`)**:
  Utilizamos `@pythnetwork/pyth-solana-receiver` para derivar direcciones de cuentas y realizar consultas off-chain.

---

### Paso 2: El Programa Solana en Rust (`lib.rs`)

En nuestro contrato inteligente en Rust, el flujo educativo es el siguiente:

1. **Definimos el Feed ID**: Cada activo financiero tiene un identificador único de 32 bytes (en hexadecimal). Para `SOL/USD` es:
   `0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d`
2. **Definimos el Límite de Edad (`MAXIMUM_AGE`)**: Para prevenir ataques que usen precios antiguos (stale prices), definimos un límite de frescura (por ejemplo, 60 segundos).
3. **Leemos la cuenta `PriceUpdateV2`**: En los argumentos de la cuenta requerimos `PriceUpdateV2` que es administrada por el oráculo de Pyth en Solana.
4. **Validamos y Obtenemos el Precio**:
   Usamos la función `price_update.get_price_no_older_than(clock, maximum_age, feed_id)` la cual valida criptográficamente que el precio provenga de Pyth, pertenezca al activo solicitado y cumpla con el límite de tiempo.
5. **Decodificamos el Valor**: El precio viene expresado como un entero y un exponente decimal.
   $$\text{Precio Real} = \text{precio bruto} \times 10^{\text{exponente}}$$

---

### Paso 3: Las Pruebas de Integración (`pyth-solana-receiver-template.ts`)

En TypeScript, demostramos dos operaciones esenciales:

1. **Lectura Off-chain**:
   Usamos el método `fetchPriceFeedAccount` para leer directamente los datos de precio guardados en la cuenta de Solana. Es totalmente gratis, rápido y no requiere transacciones firmadas.
2. **Llamada On-chain (CPI)**:
   Derivamos la dirección física de la cuenta de Pyth usando `getPriceFeedAccountAddress`. Luego enviamos una transacción llamando a nuestro contrato pasándole esta cuenta, simulando cómo un protocolo DeFi real consumiría el feed de precios para liquidaciones, préstamos o trading de forma segura.

---

## 🚀 Cómo Ejecutar e Interactuar con el Proyecto

### 1. Clonar e Instalar Dependencias

Asegúrate de que estás en la raíz del proyecto y ejecuta:
```bash
yarn install
```

### 2. Compilar el Smart Contract (Rust)

Compila el contrato inteligente para validar que las referencias del SDK y de Anchor sean correctas:
```bash
anchor build
```

### 3. Ejecutar las Pruebas en Red Local (Localnet)

Anchor levantará un validador local de Solana temporal y correrá las pruebas:
```bash
anchor test
```
*Nota: Como tu validador local está inicialmente vacío, el test detectará que la cuenta de Pyth retorna `null` o fallará la llamada on-chain. Esto es normal y la prueba incluye manejo de errores educativo para explicártelo en consola.*

### 4. 🌟 Ejecutar Pruebas con Precios Reales (Mainnet RPC)

Para ver el precio real de SOL/USD calculado en tiempo de ejecución, puedes decirle al entorno de Anchor que lea la red principal de Solana (Mainnet-Beta) donde los feeds de Pyth se actualizan constantemente:

```bash
ANCHOR_PROVIDER_URL="https://api.mainnet-beta.solana.com" anchor test
```

Verás una salida hermosa en tu consola con el precio real calculado al instante, similar a esto:

```text
📡 Conectado al nodo RPC: https://api.mainnet-beta.solana.com

=============================================
🟢 ¡Precio obtenido exitosamente desde la blockchain!
   - Par de Activos: SOL/USD
   - Precio en Bruto (Entero): 16742500000
   - Exponente: -8
   - Precio Real Calculado: $167.425 USD
=============================================
```

---

## 🎨 Cómo Personalizar a Otros Feeds de Precios

Si quieres usar otros activos, solo necesitas buscar el Feed ID de Pyth para tu cripto preferida. Aquí tienes algunos de los más populares:

| Activo | Feed ID de Pyth Network |
| :--- | :--- |
| **SOL / USD** | `0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d` |
| **BTC / USD** | `0xe62df6c8b4a9a1ad477e908ee16c3973c64b4f65d2c8ad7e6a71e411de65ef42` |
| **ETH / USD** | `0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace` |
| **USDC / USD** | `0xeaa020c61ccdefd390f775e149d54cad0bb20a75fb85b0daae51f2be7f857329` |

Para cambiarlo:
1. Edita el archivo `programs/pyth-solana-receiver-template/src/lib.rs` y cambia la constante `FEED_ID`.
2. Edita `tests/pyth-solana-receiver-template.ts` y cambia `SOL_PRICE_FEED_ID`.

---

## 🧠 Recursos Adicionales

* [Documentación Oficial de Pyth Network](https://docs.pyth.network)
* [Catálogo de Feeds de Precios de Pyth](https://pyth.network/developers/price-feeds)
* [Discord de Pyth Network](https://discord.gg/pythnetwork)

¡Felicitaciones! Ahora tienes una base sólida y educativa lista para construir el próximo gran protocolo DeFi en Solana impulsado por los oráculos ultrarrápidos de Pyth. 🌐💎
