// components/ConnectEVM.tsx
"use client";
import React, { useState } from "react";
import { ethers } from "ethers";

export default function ConnectEVM({ onConnect }: { onConnect: (addr: string, provider: any) => void }) {
  const [address, setAddress] = useState<string | null>(null);

  async function connect() {
    if (!(window as any).ethereum) return alert("Install MetaMask");
    const provider = new ethers.providers.Web3Provider((window as any).ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = provider.getSigner();
    const addr = await signer.getAddress();
    setAddress(addr);
    onConnect(addr, provider);
  }

  return (
    <div>
      {address ? <div>Connected: {address}</div> : <button onClick={connect} className="px-3 py-1 rounded bg-green-600 text-white">Connect EVM Wallet</button>}
    </div>
  );
}
