// relayer/src/index.js
require("dotenv").config();
const algosdk = require("algosdk");
const { ethers } = require("ethers");
const axios = require("axios");

const ALGOD_TOKEN = process.env.ALGOD_TOKEN;
const ALGOD_SERVER = process.env.ALGOD_SERVER; // e.g., https://testnet-api.algonode.cloud
const ALGOD_PORT = process.env.ALGOD_PORT || "";
const INDEXER_SERVER = process.env.INDEXER_SERVER; // optional

const provider = new ethers.providers.JsonRpcProvider(process.env.EVM_RPC);
const wallet = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY, provider);
const wrappedTokenAddress = process.env.WRAPPED_TOKEN_ADDRESS;
const wrappedTokenAbi = [...]; // copy ABI from compiled WrappedToken

const wrapped = new ethers.Contract(wrappedTokenAddress, wrappedTokenAbi, wallet);

const algodClient = new algosdk.Algodv2(ALGOD_TOKEN, ALGOD_SERVER, ALGOD_PORT);

async function poll() {
  // naive poll: check indexer for transactions to escrow address
  const escrow = process.env.ESCROW_ADDRESS;
  const res = await axios.get(`${process.env.INDEXER_SERVER}/v2/accounts/${escrow}/transactions`);
  const txs = res.data.transactions || [];
  for (const tx of txs) {
    // filter new txs, check memo note or app args to see destChain and destAddress
    // guard against double-processing by logging processed txids
    const txId = tx.id;
    if (await alreadyProcessed(txId)) continue;
    // parse note field to get destAddress and destChain
    const note = tx.note ? Buffer.from(tx.note, "base64").toString() : "";
    const parsed = parseNote(note);
    // verify tx (confirmations > 0)
    // then mint on EVM:
    const amount = Number(tx.payment?.amount || 0); // microalgos
    const amtOnEVM = ethers.utils.parseUnits((amount / 1e6).toString(), 18);
    const txMint = await wrapped.mint(parsed.destAddress, amtOnEVM);
    await txMint.wait();
    await markProcessed(txId);
  }
}

setInterval(poll, 15000);
