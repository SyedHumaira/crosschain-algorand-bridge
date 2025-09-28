// components/BridgeForm.tsx
"use client";
import React, { useState } from "react";
import algosdk from "algosdk";
import axios from "axios";

export default function BridgeForm({ algorandAccount }: { algorandAccount: any }) {
  const [amount, setAmount] = useState("");
  const [destChain, setDestChain] = useState("ethereum");
  const [destAddress, setDestAddress] = useState("");

  async function submit() {
    if (!algorandAccount) return alert("Connect Algorand wallet");
    // Build an Algorand payment tx to the escrow address
    const escrowAddr = process.env.NEXT_PUBLIC_ESCROW_ADDRESS!;
    const algodClient = new algosdk.Algodv2("", process.env.NEXT_PUBLIC_ALGOD_API!, "");
    const params = await algodClient.getTransactionParams().do();

    const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
      from: algorandAccount.address,
      to: escrowAddr,
      amount: Math.round(Number(amount) * 1e6),
      suggestedParams: params,
    });

    // Ask frontend user to sign using MyAlgoConnect
    const myAlgo = new (await import("@randlabs/myalgo-connect")).default();
    const signedTxn = await myAlgo.signTransaction(txn.toByte());
    const tx = await algodClient.sendRawTransaction(signedTxn.blob).do();
    console.log("sent tx", tx);

    // Inform relayer via backend API (optional) to speed up bridging
    await axios.post("/api/bridge/notify", { txId: tx.txId, destChain, destAddress });
    alert("Lock tx submitted: " + tx.txId);
  }

  return (
    <div className="space-y-2">
      <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (ALGO)" />
      <input value={destAddress} onChange={(e) => setDestAddress(e.target.value)} placeholder="Destination address" />
      <select value={destChain} onChange={(e) => setDestChain(e.target.value)}>
        <option value="ethereum">Ethereum</option>
      </select>
      <button onClick={submit} className="px-3 py-1 bg-indigo-600 text-white rounded">Start Bridge</button>
    </div>
  );
}
