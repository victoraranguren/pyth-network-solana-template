use anchor_lang::prelude::*;
use pyth_solana_receiver_sdk::price_update::{get_feed_id_from_hex, PriceUpdateV2};

// Este es el Program ID único para nuestro smart contract en Solana.
// Se genera automáticamente al compilar con Anchor.
declare_id!("CYio1bQ1UUsP7QRPhrsbGnV67uazZf5dHz9QSCuKc8S9");

/// =========================================================================
/// 📝 PARÁMETROS DE CONFIGURACIÓN DE PYTH NETWORK
/// =========================================================================

// Identificador único del Price Feed para SOL/USD en Pyth.
// Puedes encontrar otros IDs de feed en la documentación oficial: https://pyth.network/developers/price-feeds
pub const FEED_ID: &str = "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d";

// Antigüedad máxima permitida para la actualización del precio (en segundos).
// Si el precio almacenado en la cuenta de Solana es más antiguo que esto, la transacción fallará.
// Esto es una medida de seguridad crítica para evitar usar precios desactualizados u obsoletos ("stale prices").
pub const MAXIMUM_AGE: u64 = 60; // 60 segundos

#[program]
pub mod pyth_solana_receiver_template {
    use super::*;

    /// 🚀 Instrucción principal que demuestra cómo leer un precio de Pyth on-chain (CPI - Cross-Program Invocation).
    ///
    /// Para consumir datos de Pyth en Solana, no hacemos una llamada HTTP. En su lugar, el SDK de Pyth
    /// lee una cuenta de actualización de precio (`PriceUpdateV2`) que ha sido previamente actualizada en Solana
    /// mediante el receptor de Pyth (Pyth Solana Receiver).
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        // 1. Obtenemos la referencia a la cuenta 'price_update' pasada en los argumentos de la transacción.
        let price_update = &ctx.accounts.price_update;
        
        // 2. Convertimos el ID del Feed en formato hexadecimal (String) a una estructura nativa de bytes compatible con Pyth.
        let feed_id = get_feed_id_from_hex(FEED_ID)?;

        // 3. Consultamos el precio más reciente validando su frescura.
        // El método `get_price_no_older_than` realiza tres acciones cruciales de seguridad tras bambalinas:
        //    a) Valida que la cuenta pertenece verdaderamente al receptor oficial de Pyth.
        //    b) Valida que el ID del feed en la cuenta coincide con el solicitado (SOL/USD).
        //    c) Valida que la marca de tiempo (timestamp) de la actualización no sea más antigua que clock.unix_timestamp - MAXIMUM_AGE.
        let price = price_update.get_price_no_older_than(
            &Clock::get()?,
            MAXIMUM_AGE,
            &feed_id,
        )?;

        // 4. Imprimimos el resultado educativo en los logs del validador de Solana (visibles en tests/logs de exploración).
        // En Rust y Anchor, 'msg!' sirve para emitir logs en la blockchain.
        msg!("--- [Pyth Network Solana Template] ---");
        msg!("Estructura de precio completa de Pyth: {:?}", price);
        
        // Explicación de los campos clave en la estructura de precio:
        // - price.price: El valor entero (por ejemplo, 14250000000)
        // - price.exponent: El factor de escala negativo (por ejemplo, -9 para 9 decimales).
        // El precio real se calcula matemáticamente como: precio_real = price * 10^exponent
        msg!("Precio bruto (entero): {}", price.price);
        msg!("Exponente de escala: {}", price.exponent);
        
        // Además, Pyth provee un rango de confianza (confidence interval) 'conf' que representa el margen de error estimado del precio.
        msg!("Intervalo de confianza (margen de error): ±{}", price.conf);
        msg!("--------------------------------------");
        
        Ok(())
    }
}

/// 🏦 DEFINICIÓN DE LAS CUENTAS NECESARIAS PARA LA INSTRUCCIÓN
///
/// En Solana, todas las cuentas que una transacción va a leer o escribir deben declararse explícitamente de antemano.
#[derive(Accounts)]
pub struct Initialize<'info> {
    // La cuenta que firma la transacción y paga por los costos de almacenamiento y gas (computación).
    #[account(mut)]
    pub payer: Signer<'info>,
    
    /// 🔮 La cuenta de Pyth que contiene los datos de precio en tiempo real.
    /// Es de tipo `Account<'info, PriceUpdateV2>`.
    /// 
    /// En Solana localnet/mainnet, el cliente de nuestra app primero actualiza esta cuenta con firmas
    /// de los oráculos de Pyth, y luego nuestro programa la lee de forma segura on-chain.
    pub price_update: Account<'info, PriceUpdateV2>,
    
    // El programa del sistema de Solana, requerido para cualquier inicialización o transferencia básica de SOL.
    pub system_program: Program<'info, System>,
}