import React, { useEffect, useState } from "react";
import { checkFujiContractReachable } from "../../utils/contract";

const FUJI_CHAIN_ID = 43113;

function shortenAddress(address) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function parseChainId(chainId) {
  const parsed = Number.parseInt(chainId, 16);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function Topbar({
  sectionTitle,
  onToggleSidebar,
  isSidebarCollapsed,
  theme,
  onToggleTheme,
}) {
  const [walletAddress, setWalletAddress] = useState("");
  const [walletChainId, setWalletChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [isFujiReachable, setIsFujiReachable] = useState(null);

  useEffect(() => {
    let active = true;
    const ethereum = window.ethereum;

    async function readWalletState() {
      if (!ethereum) return;
      try {
        const [accounts, chainId] = await Promise.all([
          ethereum.request({ method: "eth_accounts" }),
          ethereum.request({ method: "eth_chainId" }),
        ]);
        if (!active) return;
        setWalletAddress(
          Array.isArray(accounts) && typeof accounts[0] === "string"
            ? accounts[0]
            : ""
        );
        setWalletChainId(parseChainId(chainId));
      } catch {
        if (active) {
          setWalletAddress("");
          setWalletChainId(null);
        }
      }
    }

    async function checkFuji() {
      try {
        await checkFujiContractReachable();
        if (active) setIsFujiReachable(true);
      } catch {
        if (active) setIsFujiReachable(false);
      }
    }

    function handleAccountsChanged(accounts) {
      setWalletAddress(
        Array.isArray(accounts) && typeof accounts[0] === "string"
          ? accounts[0]
          : ""
      );
    }

    function handleChainChanged(chainId) {
      setWalletChainId(parseChainId(chainId));
    }

    void readWalletState();
    void checkFuji();
    const healthCheck = window.setInterval(checkFuji, 30000);
    ethereum?.on?.("accountsChanged", handleAccountsChanged);
    ethereum?.on?.("chainChanged", handleChainChanged);

    return () => {
      active = false;
      window.clearInterval(healthCheck);
      ethereum?.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum?.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  async function handleConnectWallet() {
    if (!window.ethereum) {
      setWalletError("MetaMask was not detected. Install or enable a wallet.");
      return;
    }

    setWalletError("");
    setIsConnecting(true);
    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const account = Array.isArray(accounts) ? accounts[0] : "";
      if (typeof account !== "string" || !account) {
        throw new Error("No wallet account was returned.");
      }
      setWalletAddress(account);
      const chainId = await window.ethereum.request({
        method: "eth_chainId",
      });
      setWalletChainId(parseChainId(chainId));
    } catch (error) {
      setWalletError(
        error instanceof Error ? error.message : "Wallet connection failed."
      );
    } finally {
      setIsConnecting(false);
    }
  }

  const networkIsHealthy =
    isFujiReachable === true &&
    (!walletAddress || walletChainId === FUJI_CHAIN_ID);
  const statusClass = (isHealthy) =>
    isHealthy ? "status-pill is-online" : "status-pill is-offline";

  return (
    <header className="topbar">
      <div className="topbar-main">
        <div className="topbar-left">
          <button
            type="button"
            className="menu-toggle-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar navigation"
            title="Toggle sidebar navigation"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" />
              {isSidebarCollapsed && <path d="M9 6v12" />}
            </svg>
          </button>

          <div className="topbar-breadcrumb">
            <span>PATWARI</span>
            <span>/</span>
            <strong>{sectionTitle}</strong>
          </div>
        </div>

        <div className="topbar-controls">
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            aria-pressed={theme === "dark"}
          >
            {theme === "light" ? "Dark" : "Light"}
          </button>
          <button
            type="button"
            className="wallet-button"
            onClick={handleConnectWallet}
            disabled={isConnecting}
            aria-label={walletError || (walletAddress
              ? `Connected wallet ${walletAddress}`
              : "Connect wallet")}
            title={walletError || undefined}
          >
            {isConnecting
              ? "Connecting…"
              : walletAddress
                ? shortenAddress(walletAddress)
                : "Connect"}
          </button>
        </div>
      </div>

      <div className="topbar-right" role="group" aria-label="Network status">
        <span
          className={statusClass(networkIsHealthy)}
          role="status"
          aria-label={`Avalanche Fuji network ${
            networkIsHealthy ? "connected" : "unavailable"
          }`}
        >
          <span className="status-dot" />
          Avalanche Fuji Testnet (43113)
        </span>
        <span
          className={statusClass(isFujiReachable === true)}
          role="status"
          aria-label={`Patwari contract ${
            isFujiReachable === true ? "reachable" : "unavailable"
          }`}
        >
          <span className="status-dot" />
          Contract Live · Fuji
        </span>
      </div>
    </header>
  );
}
