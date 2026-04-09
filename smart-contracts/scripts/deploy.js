const { SorobanRpc, Networks, TransactionBuilder, Contract, Address, ScInt, xdr } = require('soroban-client');
const { fetch } = require('node-fetch');

// Configuration
const NETWORK = Networks.TESTNET;
const RPC_URL = 'https://soroban-testnet.stellar.org';
const CONTRACT_WASM_PATH = './target/wasm32-unknown-unknown/release/trustamp_certificates.wasm';

async function deployContract() {
  console.log('Deploying TruStamp Certificate Contract...');

  try {
    // Connect to Soroban RPC
    const server = new SorobanRpc.Server(RPC_URL, {
      allowHttp: true
    });

    // Load the contract WASM
    const fs = require('fs');
    const contractWasm = fs.readFileSync(CONTRACT_WASM_PATH);
    
    console.log('Contract WASM loaded, size:', contractWasm.length);

    // Create a source account (this should be funded on testnet)
    const sourceKeyPair = require('stellar-sdk').Keypair.random();
    const sourcePublicKey = sourceKeyPair.publicKey();
    
    console.log('Source account:', sourcePublicKey);

    // Fund the source account using friendbot (testnet only)
    console.log('Funding source account...');
    const friendbotResponse = await fetch(`https://friendbot.stellar.org?addr=${sourcePublicKey}`);
    if (!friendbotResponse.ok) {
      throw new Error('Failed to fund source account');
    }
    console.log('Source account funded');

    // Get the source account
    const sourceAccount = await server.getAccount(sourcePublicKey);

    // Upload contract WASM
    console.log('Uploading contract WASM...');
    const uploadTx = new TransactionBuilder(sourceAccount, {
      fee: '100',
      networkPassphrase: NETWORK,
    })
      .setTimeout(30)
      .addOperation(
        xdr.Operation.host(
          new xdr.HostFunction.hostFunctionTypeUploadContractWasm({
            wasm: contractWasm
          })
        )
      )
      .build();

    const uploadResult = await server.sendTransaction(uploadTx);
    const uploadTxResult = await server.getTransaction(uploadResult.hash);

    if (!uploadTxResult.status === 'SUCCESS') {
      throw new Error('Failed to upload contract WASM');
    }

    const wasmId = uploadTxResult.returnValue.value().toString('hex');
    console.log('Contract WASM uploaded with ID:', wasmId);

    // Create contract instance
    console.log('Creating contract instance...');
    const createTx = new TransactionBuilder(sourceAccount, {
      fee: '100',
      networkPassphrase: NETWORK,
    })
      .setTimeout(30)
      .addOperation(
        xdr.Operation.host(
          new xdr.HostFunction.hostFunctionTypeCreateContract({
            contractIdPreimage: xdr.ContractIdPreimage.fromAddress(
              new Address(sourcePublicKey).toScAddress()
            ),
            executable: xdr.ContractExecutable.wasmRef(
              Buffer.from(wasmId, 'hex')
            )
          })
        )
      )
      .build();

    const createResult = await server.sendTransaction(createTx);
    const createTxResult = await server.getTransaction(createResult.hash);

    if (!createTxResult.status === 'SUCCESS') {
      throw new Error('Failed to create contract instance');
    }

    const contractAddress = createTxResult.returnValue.address().toString();
    console.log('Contract deployed at address:', contractAddress);

    // Initialize the contract
    console.log('Initializing contract...');
    const contract = new Contract(contractAddress);
    const adminAddress = new Address(sourcePublicKey);

    const initTx = new TransactionBuilder(sourceAccount, {
      fee: '100',
      networkPassphrase: NETWORK,
    })
      .setTimeout(30)
      .addOperation(contract.call(
        "initialize",
        adminAddress.toScAddress()
      ))
      .build();

    const initResult = await server.sendTransaction(initTx);
    const initTxResult = await server.getTransaction(initResult.hash);

    if (!initTxResult.status === 'SUCCESS') {
      throw new Error('Failed to initialize contract');
    }

    console.log('Contract initialized successfully!');

    // Test the contract
    console.log('Testing contract...');
    await testContract(server, sourceKeyPair, contractAddress);

    console.log('\n=== DEPLOYMENT COMPLETE ===');
    console.log('Contract Address:', contractAddress);
    console.log('WASM ID:', wasmId);
    console.log('Admin Address:', sourcePublicKey);

  } catch (error) {
    console.error('Deployment failed:', error);
    process.exit(1);
  }
}

async function testContract(server, keyPair, contractAddress) {
  try {
    const contract = new Contract(contractAddress);
    const publicKey = keyPair.publicKey();
    const account = await server.getAccount(publicKey);

    // Test adding an authorized issuer
    const addIssuerTx = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: NETWORK,
    })
      .setTimeout(30)
      .addOperation(contract.call(
        "add_authorized_issuer",
        new Address(publicKey).toScAddress(),
        new Address(publicKey).toScAddress()
      ))
      .build();

    const addIssuerResult = await server.sendTransaction(addIssuerTx);
    const addIssuerTxResult = await server.getTransaction(addIssuerResult.hash);

    if (addIssuerTxResult.status === 'SUCCESS') {
      console.log('Authorized issuer added successfully');
    }

    // Test certificate issuance
    const recipientKeyPair = require('stellar-sdk').Keypair.random();
    const recipientAddress = new Address(recipientKeyPair.publicKey());

    const issueTx = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: NETWORK,
    })
      .setTimeout(30)
      .addOperation(contract.call(
        "issue_certificate",
        new Address(publicKey).toScAddress(),
        recipientAddress.toScAddress(),
        {
          title: "Bachelor of Computer Science",
          certificate_type: "Degree",
          issue_date: Date.now(),
          description: "Test certificate for TruStamp platform",
          verification_code: "TEST-123456",
          metadata: []
        }
      ))
      .build();

    const issueResult = await server.sendTransaction(issueTx);
    const issueTxResult = await server.getTransaction(issueResult.hash);

    if (issueTxResult.status === 'SUCCESS') {
      const certificateId = issueTxResult.returnValue.value().toString();
      console.log('Certificate issued with ID:', certificateId);

      // Test certificate verification
      const verifyTx = new TransactionBuilder(account, {
        fee: '100',
        networkPassphrase: NETWORK,
      })
        .setTimeout(30)
        .addOperation(contract.call(
          "verify_certificate",
          new ScInt(certificateId).toI128()
        ))
        .build();

      const verifyResult = await server.sendTransaction(verifyTx);
      const verifyTxResult = await server.getTransaction(verifyResult.hash);

      if (verifyTxResult.status === 'SUCCESS') {
        console.log('Certificate verified successfully');
      }
    }

  } catch (error) {
    console.error('Contract test failed:', error);
  }
}

// Run deployment
if (require.main === module) {
  deployContract().catch(console.error);
}

module.exports = { deployContract };
