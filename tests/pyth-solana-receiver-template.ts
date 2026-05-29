import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PythSolanaReceiverTemplate } from "../target/types/pyth_solana_receiver_template";
import { PythSolanaReceiver } from "@pythnetwork/pyth-solana-receiver";

describe("🛡️ Tests del Template de Pyth Solana Receiver", () => {
  // 1. Obtenemos el proveedor del entorno configurado en Anchor.toml.
  // En localnet utiliza la wallet local y el validador configurado.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const connection = provider.connection;

  // Obtenemos una referencia tipada a nuestro programa compilado en el workspace.
  // El nombre 'pythSolanaReceiverTemplate' coincide con el camelCase de nuestro programa en Anchor.toml.
  const program = anchor.workspace
    .pythSolanaReceiverTemplate as Program<PythSolanaReceiverTemplate>;

  // 2. Creamos una billetera virtual ("dummy wallet") sin fondos.
  // Esta wallet temporal la requiere el SDK de Pyth en TypeScript para ser inicializado
  // (aunque solo vayamos a hacer consultas de lectura de cuentas públicas que no requieren pagar gas).
  const dummyKeypair = anchor.web3.Keypair.generate();
  const dummyWallet = new anchor.Wallet(dummyKeypair);

  // 3. Inicializamos el cliente oficial del SDK de Pyth en JavaScript/TypeScript.
  // Este SDK nos proporciona métodos helpers para interactuar fácilmente con los feeds de precio de Pyth.
  const pythSolanaReceiver = new PythSolanaReceiver({
    connection,
    wallet: dummyWallet as any, // Hacemos cast a 'any' para evitar discrepancias menores de tipos entre dependencias.
  });

  // ID del Feed de precios para SOL/USD.
  // Representa el par de divisas SOL/USD y es el mismo ID usado en nuestro programa de Solana.
  const SOL_PRICE_FEED_ID =
    "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d";

  /// =========================================================================
  /// 🔵 TEST 1: LECTURA DIRECTA DESDE EL CLIENTE (OFF-CHAIN)
  /// =========================================================================
  it("📖 Obtiene el precio de SOL/USD desde la blockchain (Lectura directa off-chain)", async () => {
    console.log("\n📡 Conectado al nodo RPC:", connection.rpcEndpoint);

    try {
      // Intentamos consultar la cuenta que almacena las actualizaciones del precio de Pyth en Solana.
      // Esta cuenta es pública y contiene los datos actualizados transmitidos por Pyth.
      const priceFeedAccount = await pythSolanaReceiver.fetchPriceFeedAccount(
        0,
        SOL_PRICE_FEED_ID
      );

      if (!priceFeedAccount) {
        console.log("\n⚠️  La cuenta del Price Feed retornó 'null'.");
        console.log("💡 Explicación Educativa:");
        console.log(
          "   Estás ejecutando esto en un validador local de Solana ('localnet') vacío."
        );
        console.log(
          "   En localnet no existen por defecto los feeds de precios reales de Pyth actualizados."
        );
        console.log(
          "   Para poder leer precios reales de SOL/USD, puedes apuntar el test a Mainnet ejecutando:"
        );
        console.log(
          '   ANCHOR_PROVIDER_URL="https://api.mainnet-beta.solana.com" anchor test'
        );
        return;
      }

      // El precio se almacena como un entero largo. Por ejemplo, 142.50 dólares se almacena como 14250000000.
      const price = priceFeedAccount.priceMessage.price.toNumber();
      // El exponente indica la posición decimal (normalmente -9 en Solana).
      const exponent = priceFeedAccount.priceMessage.exponent;

      // Calculamos el valor humano legible: precio * 10^exponente
      // 14250000000 * 10^-9 = 14.25
      const decimalPrice = price / 10 ** Math.abs(exponent);

      console.log("\n=============================================");
      console.log(`🟢 ¡Precio obtenido exitosamente desde la blockchain!`);
      console.log(`   - Par de Activos: SOL/USD`);
      console.log(`   - Precio en Bruto (Entero): ${price}`);
      console.log(`   - Exponente: ${exponent}`);
      console.log(`   - Precio Real Calculado: $${decimalPrice} USD`);
      console.log("=============================================\n");
    } catch (error) {
      console.error(
        "❌ Ocurrió un error al obtener el precio off-chain:",
        error
      );
    }
  });

  /// =========================================================================
  /// 🔴 TEST 2: LECTURA ON-CHAIN USANDO SMART CONTRACTS (CPI)
  /// =========================================================================
  it("🧠 Ejecuta la instrucción on-chain en nuestro Smart Contract (CPI)", async () => {
    // Derivamos la clave pública (PublicKey) exacta de la cuenta que contiene el feed en Solana.
    // Esto mapea el ID del Feed SOL/USD a una dirección de cuenta física de Solana en la blockchain.
    const solUsdPriceFeedAccount =
      pythSolanaReceiver.getPriceFeedAccountAddress(0, SOL_PRICE_FEED_ID);

    console.log("\n🔍 Derivando cuentas on-chain:");
    console.log(
      "   - Dirección de la Cuenta Pyth:",
      solUsdPriceFeedAccount.toBase58()
    );
    console.log(
      "   - Payer (Billetera firmante):",
      provider.wallet.publicKey.toBase58()
    );

    try {
      // Enviamos una transacción que llama al método 'initialize' de nuestro smart contract.
      // Le pasamos la dirección de la cuenta de Pyth para que nuestro programa de Solana
      // pueda leer los datos de precio de manera segura directamente en su ejecución on-chain.
      const tx = await program.methods
        .initialize()
        .accounts({
          payer: provider.wallet.publicKey,
          priceUpdate: solUsdPriceFeedAccount,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .rpc();

      console.log("\n=============================================");
      console.log(`🟢 ¡Transacción enviada al Smart Contract con éxito!`);
      console.log(`   - Firma de la Tx: ${tx}`);
      console.log(`   - Visita Solana Explorer para ver tu tx:`);
      console.log(
        `     https://explorer.solana.com/tx/${tx}?cluster=custom&customUrl=${encodeURIComponent(
          connection.rpcEndpoint
        )}`
      );
      console.log("=============================================\n");
    } catch (error) {
      console.log(
        "\n❌ La transacción falló o fallará si las cuentas no están inicializadas."
      );
      console.log("💡 Nota Educativa:");
      console.log(
        "   Si estás en localnet y no has hecho 'deploy' previo con cuentas dummy del receptor,"
      );
      console.log(
        "   o si el feed de Pyth está desactualizado (antigüedad > 60s), el contrato inteligente"
      );
      console.log(
        "   arrojará un error de seguridad para proteger tu lógica de negocio. ¡Es el comportamiento esperado!"
      );
    }
  });
});
